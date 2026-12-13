import Delivery from "../models/Delivery.js";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import ApiError from "../utils/ApiError.js";
import { ensureValidTransition } from "./orderService.js";
import { createNotification } from "./notificationService.js";
import { emitToOrder, emitToRestaurant, emitToUser } from "../sockets/socket.js";

export const getAvailableDeliveries = async (partnerId) => {
  return Delivery.find({
    status: "AVAILABLE",
    deliveryPartner: null,
    rejectedBy: { $ne: partnerId },
  })
    .populate("order", "orderNumber totalAmount paymentMethod items status createdAt")
    .populate("restaurant", "name logo phone address")
    .sort({ createdAt: -1 });
};

export const getPartnerDeliveries = async (partnerId, statusFilter) => {
  const query = { deliveryPartner: partnerId };
  if (statusFilter === "active") {
    query.status = { $in: ["ASSIGNED", "PICKED_UP", "OUT_FOR_DELIVERY"] };
  } else if (statusFilter === "history") {
    query.status = "DELIVERED";
  }

  return Delivery.find(query)
    .populate("order", "orderNumber totalAmount paymentMethod paymentStatus items status deliveryInstructions")
    .populate("restaurant", "name logo phone address")
    .populate("customer", "name phone")
    .sort({ updatedAt: -1 });
};

export const acceptDeliveryAssignment = async (deliveryId, partner) => {
  const delivery = await Delivery.findOneAndUpdate(
    {
      _id: deliveryId,
      status: "AVAILABLE",
      deliveryPartner: null,
    },
    {
      $set: {
        deliveryPartner: partner._id,
        status: "ASSIGNED",
        assignedAt: new Date(),
      },
    },
    { new: true }
  )
    .populate("order")
    .populate("restaurant", "name owner address phone")
    .populate("customer", "name phone");

  if (!delivery) {
    throw new ApiError(409, "Delivery request is no longer available");
  }

  await Order.findByIdAndUpdate(delivery.order._id, {
    deliveryPartner: partner._id,
  });

  await createNotification({
    userId: delivery.customer._id,
    title: "Delivery Partner Assigned",
    message: `${partner.name} will deliver your order ${delivery.order.orderNumber}.`,
    type: "DELIVERY",
    relatedOrder: delivery.order._id,
  });

  emitToUser(delivery.customer._id, "delivery:assigned", delivery);
  emitToOrder(delivery.order._id, "delivery:assigned", delivery);
  emitToRestaurant(delivery.restaurant._id, "delivery:assigned", delivery);

  return delivery;
};

export const rejectDeliveryAssignment = async (deliveryId, partnerId) => {
  const delivery = await Delivery.findById(deliveryId);
  if (!delivery) {
    throw new ApiError(404, "Delivery not found");
  }
  if (delivery.status !== "AVAILABLE") {
    throw new ApiError(400, "Only available delivery requests can be rejected");
  }

  if (!delivery.rejectedBy.some((id) => id.toString() === partnerId.toString())) {
    delivery.rejectedBy.push(partnerId);
    await delivery.save();
  }

  return delivery;
};

export const updateDeliveryStatus = async ({ deliveryId, partnerId, status }) => {
  const validTargets = ["PICKED_UP", "OUT_FOR_DELIVERY", "DELIVERED"];
  if (!validTargets.includes(status)) {
    throw new ApiError(400, `Status must be one of: ${validTargets.join(", ")}`);
  }

  const delivery = await Delivery.findById(deliveryId).populate("restaurant", "name owner");
  if (!delivery) {
    throw new ApiError(404, "Delivery record not found");
  }

  if (!delivery.deliveryPartner || delivery.deliveryPartner.toString() !== partnerId.toString()) {
    throw new ApiError(403, "You can only update deliveries assigned to you");
  }

  const order = await Order.findById(delivery.order);
  if (!order) {
    throw new ApiError(404, "Associated order not found");
  }

  ensureValidTransition(order.status, status);

  delivery.status = status;
  if (status === "PICKED_UP") delivery.pickedUpAt = new Date();
  if (status === "OUT_FOR_DELIVERY") delivery.outForDeliveryAt = new Date();
  if (status === "DELIVERED") {
    delivery.deliveredAt = new Date();
    order.deliveredAt = new Date();
    if (order.paymentMethod === "COD" && order.paymentStatus === "PENDING") {
      order.paymentStatus = "PAID";
      await Payment.findOneAndUpdate(
        { order: order._id },
        { status: "PAID", paidAt: new Date() }
      );
    }
  }

  order.status = status;
  order.statusHistory.push({
    status,
    note: `Delivery partner updated status to ${status}`,
    updatedBy: partnerId,
  });

  await delivery.save();
  await order.save();

  const populatedOrder = await Order.findById(order._id)
    .populate("restaurant", "name logo address phone estimatedDeliveryTime")
    .populate("customer", "name email phone")
    .populate("deliveryPartner", "name phone deliveryProfile");

  await createNotification({
    userId: order.customer,
    title: `Order ${status.replaceAll("_", " ")}`,
    message: `Your order ${order.orderNumber} is now ${status.replaceAll("_", " ")}.`,
    type: "DELIVERY",
    relatedOrder: order._id,
  });

  emitToUser(order.customer, "order:status_updated", populatedOrder);
  emitToOrder(order._id, "order:status_updated", populatedOrder);
  emitToRestaurant(delivery.restaurant._id, "order:status_updated", populatedOrder);

  return { delivery, order: populatedOrder };
};
