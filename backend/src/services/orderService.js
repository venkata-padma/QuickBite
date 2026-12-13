import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import Address from "../models/Address.js";
import Food from "../models/Food.js";
import Restaurant from "../models/Restaurant.js";
import Delivery from "../models/Delivery.js";
import ApiError from "../utils/ApiError.js";
import { createNotification } from "./notificationService.js";
import {
  emitToDeliveryPartners,
  emitToOrder,
  emitToRestaurant,
  emitToUser,
} from "../sockets/socket.js";

const TAX_RATE = 0.05;

export const ALLOWED_ORDER_TRANSITIONS = {
  PENDING: ["CONFIRMED", "REJECTED", "CANCELLED"],
  CONFIRMED: ["PREPARING", "CANCELLED"],
  PREPARING: ["READY_FOR_PICKUP"],
  READY_FOR_PICKUP: ["PICKED_UP"],
  PICKED_UP: ["OUT_FOR_DELIVERY"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
  DELIVERED: [],
  REJECTED: [],
  CANCELLED: [],
};

/**
 * Runs critical multi-document operations inside a MongoDB transaction when supported
 * by the deployment (replica set / Atlas), with a clean fallback for standalone instances.
 */
export const withTransaction = async (work) => {
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } catch (error) {
    const isStandaloneError =
      error?.code === 20 ||
      error?.message?.includes("Transaction numbers are only allowed on a replica set");
    if (isStandaloneError) {
      return await work(null);
    }
    throw error;
  } finally {
    await session.endSession();
  }
};

export const calculateCartSummary = (cart) => {
  if (!cart || !cart.items || cart.items.length === 0) {
    return {
      subtotal: 0,
      deliveryFee: 0,
      tax: 0,
      totalAmount: 0,
    };
  }

  let subtotal = 0;
  for (const item of cart.items) {
    const food = item.food;
    if (!food) continue;
    const unitPrice =
      food.discountPrice !== null && food.discountPrice !== undefined
        ? food.discountPrice
        : food.price;
    subtotal += unitPrice * item.quantity;
  }

  subtotal = Number(subtotal.toFixed(2));
  const deliveryFee = Number((cart.restaurant?.deliveryFee ?? 0).toFixed(2));
  const tax = Number((subtotal * TAX_RATE).toFixed(2));
  const totalAmount = Number((subtotal + deliveryFee + tax).toFixed(2));

  return { subtotal, deliveryFee, tax, totalAmount };
};

const generateOrderNumber = () => {
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `QB-${Date.now().toString().slice(-6)}-${rand}`;
};

export const placeOrderFromCart = async ({
  user,
  addressId,
  deliveryAddress,
  deliveryInstructions,
  paymentMethod,
  idempotencyKey,
}) => {
  // Prevent duplicate checkout requests via idempotency key
  if (idempotencyKey) {
    const existingOrder = await Order.findOne({
      idempotencyKey,
      customer: user._id,
    }).populate("restaurant", "name logo address phone estimatedDeliveryTime");
    if (existingOrder) {
      return { order: existingOrder, duplicate: true };
    }
  }

  // Resolve delivery address
  let resolvedAddress = deliveryAddress;
  if (addressId) {
    const savedAddress = await Address.findOne({ _id: addressId, user: user._id });
    if (!savedAddress) {
      throw new ApiError(404, "Selected delivery address not found");
    }
    resolvedAddress = {
      label: savedAddress.label,
      fullName: savedAddress.fullName,
      phone: savedAddress.phone,
      street: savedAddress.street,
      apartment: savedAddress.apartment,
      city: savedAddress.city,
      state: savedAddress.state,
      postalCode: savedAddress.postalCode,
      landmark: savedAddress.landmark,
    };
  }

  if (!resolvedAddress) {
    throw new ApiError(400, "Delivery address is required to place an order");
  }

  const createdOrder = await withTransaction(async (session) => {
    const cartQuery = Cart.findOne({ user: user._id })
      .populate("restaurant")
      .populate("items.food");
    if (session) cartQuery.session(session);
    const cart = await cartQuery;

    if (!cart || cart.items.length === 0 || !cart.restaurant) {
      throw new ApiError(400, "Your cart is empty");
    }

    const restaurant = cart.restaurant;
    if (!restaurant.isApproved || !restaurant.isActive || !restaurant.isOpen) {
      throw new ApiError(400, "This restaurant is currently unavailable for orders");
    }

    const orderItems = [];
    let subtotal = 0;

    for (const entry of cart.items) {
      const food = entry.food;
      if (!food || food.restaurant.toString() !== restaurant._id.toString()) {
        throw new ApiError(400, "Cart contains an invalid food item");
      }
      if (!food.isAvailable) {
        throw new ApiError(400, `'${food.name}' is currently unavailable`);
      }

      const unitPrice =
        food.discountPrice !== null && food.discountPrice !== undefined
          ? food.discountPrice
          : food.price;
      const itemSubtotal = Number((unitPrice * entry.quantity).toFixed(2));
      subtotal += itemSubtotal;

      orderItems.push({
        food: food._id,
        name: food.name,
        price: unitPrice,
        image: food.image || "",
        quantity: entry.quantity,
        subtotal: itemSubtotal,
      });
    }

    subtotal = Number(subtotal.toFixed(2));
    if (subtotal < restaurant.minOrderAmount) {
      throw new ApiError(
        400,
        `Minimum order amount for ${restaurant.name} is ${restaurant.minOrderAmount}`
      );
    }

    const deliveryFee = Number(restaurant.deliveryFee.toFixed(2));
    const tax = Number((subtotal * TAX_RATE).toFixed(2));
    const totalAmount = Number((subtotal + deliveryFee + tax).toFixed(2));
    const commissionRate = restaurant.commissionRate ?? 15;
    const commissionAmount = Number(((subtotal * commissionRate) / 100).toFixed(2));
    const restaurantEarnings = Number((subtotal - commissionAmount).toFixed(2));

    const orderPayload = {
      orderNumber: generateOrderNumber(),
      customer: user._id,
      restaurant: restaurant._id,
      items: orderItems,
      deliveryAddress: resolvedAddress,
      deliveryInstructions: deliveryInstructions || "",
      subtotal,
      deliveryFee,
      tax,
      totalAmount,
      commissionRate,
      commissionAmount,
      restaurantEarnings,
      paymentMethod,
      paymentStatus: "PENDING",
      status: "PENDING",
      statusHistory: [
        {
          status: "PENDING",
          note: "Order placed by customer",
          updatedBy: user._id,
        },
      ],
      ...(idempotencyKey ? { idempotencyKey } : {}),
    };

    const [order] = await Order.create([orderPayload], session ? { session } : undefined);

    await Payment.create(
      [
        {
          order: order._id,
          user: user._id,
          method: paymentMethod,
          amount: totalAmount,
          status: "PENDING",
          transactionId: paymentMethod === "COD" ? `COD-${order.orderNumber}` : "",
        },
      ],
      session ? { session } : undefined
    );

    // Update food & restaurant counters
    for (const item of orderItems) {
      await Food.findByIdAndUpdate(
        item.food,
        { $inc: { totalOrdered: item.quantity } },
        session ? { session } : undefined
      );
    }
    await Restaurant.findByIdAndUpdate(
      restaurant._id,
      { $inc: { totalOrders: 1 } },
      session ? { session } : undefined
    );

    // Clear customer cart
    cart.restaurant = null;
    cart.items = [];
    await cart.save(session ? { session } : undefined);

    return { order, restaurant };
  });

  const { order, restaurant } = createdOrder;

  const populatedOrder = await Order.findById(order._id)
    .populate("restaurant", "name logo address phone estimatedDeliveryTime")
    .populate("customer", "name email phone");

  // Real-time notifications & events after DB persistence
  await createNotification({
    userId: restaurant.owner,
    title: "New Order Received",
    message: `Order ${order.orderNumber} (${order.items.length} items) needs confirmation.`,
    type: "ORDER",
    relatedOrder: order._id,
  });

  emitToRestaurant(restaurant._id, "order:created", populatedOrder);

  return { order: populatedOrder, duplicate: false };
};

export const ensureValidTransition = (currentStatus, nextStatus) => {
  const allowed = ALLOWED_ORDER_TRANSITIONS[currentStatus] || [];
  if (!allowed.includes(nextStatus)) {
    throw new ApiError(
      400,
      `Invalid order status transition from '${currentStatus}' to '${nextStatus}'`
    );
  }
};

export const updateOrderStatusByOwner = async ({ orderId, ownerId, status, note }) => {
  const restaurant = await Restaurant.findOne({ owner: ownerId });
  if (!restaurant) {
    throw new ApiError(404, "Restaurant profile not found for this owner");
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  if (order.restaurant.toString() !== restaurant._id.toString()) {
    throw new ApiError(403, "You can only manage orders belonging to your own restaurant");
  }

  const ownerAllowedTargets = ["CONFIRMED", "PREPARING", "READY_FOR_PICKUP", "REJECTED"];
  if (!ownerAllowedTargets.includes(status)) {
    throw new ApiError(
      403,
      `Restaurant owners can only transition orders to: ${ownerAllowedTargets.join(", ")}`
    );
  }

  ensureValidTransition(order.status, status);

  order.status = status;
  if (status === "REJECTED") {
    order.rejectionReason = note || "Rejected by restaurant";
    if (order.paymentStatus === "PAID") {
      order.paymentStatus = "REFUNDED";
      await Payment.findOneAndUpdate({ order: order._id }, { status: "REFUNDED" });
    }
  }

  order.statusHistory.push({
    status,
    note: note || `Order marked as ${status}`,
    updatedBy: ownerId,
  });

  await order.save();

  // Create Delivery assignment pool entry when order reaches READY_FOR_PICKUP (or CONFIRMED)
  if (status === "READY_FOR_PICKUP") {
    const existingDelivery = await Delivery.findOne({ order: order._id });
    if (!existingDelivery) {
      const delivery = await Delivery.create({
        order: order._id,
        restaurant: restaurant._id,
        customer: order.customer,
        status: "AVAILABLE",
        pickupAddress: {
          name: restaurant.name,
          phone: restaurant.phone,
          street: restaurant.address.street,
          city: restaurant.address.city,
          state: restaurant.address.state,
          postalCode: restaurant.address.postalCode,
        },
        dropoffAddress: order.deliveryAddress,
        deliveryFee: order.deliveryFee,
        partnerEarning: Math.max(25, Number((order.deliveryFee * 0.85).toFixed(2))),
      });
      emitToDeliveryPartners("delivery:available", delivery);
    }
  }

  const populated = await Order.findById(order._id)
    .populate("restaurant", "name logo address phone estimatedDeliveryTime")
    .populate("customer", "name email phone")
    .populate("deliveryPartner", "name phone deliveryProfile");

  await createNotification({
    userId: order.customer,
    title: `Order ${status.replaceAll("_", " ")}`,
    message: `Your order ${order.orderNumber} from ${restaurant.name} is now ${status.replaceAll("_", " ")}.`,
    type: "ORDER",
    relatedOrder: order._id,
  });

  emitToUser(order.customer, "order:status_updated", populated);
  emitToOrder(order._id, "order:status_updated", populated);

  return populated;
};

export const cancelOrderByCustomer = async ({ orderId, customerId, reason }) => {
  const order = await Order.findById(orderId).populate("restaurant", "name owner");
  if (!order) {
    throw new ApiError(404, "Order not found");
  }

  if (order.customer.toString() !== customerId.toString()) {
    throw new ApiError(403, "You can only cancel your own orders");
  }

  if (!["PENDING", "CONFIRMED"].includes(order.status)) {
    throw new ApiError(
      400,
      `Order cannot be cancelled once it is '${order.status}'`
    );
  }

  ensureValidTransition(order.status, "CANCELLED");

  order.status = "CANCELLED";
  order.cancellationReason = reason || "Cancelled by customer";
  if (order.paymentStatus === "PAID") {
    order.paymentStatus = "REFUNDED";
    await Payment.findOneAndUpdate({ order: order._id }, { status: "REFUNDED" });
  }
  order.statusHistory.push({
    status: "CANCELLED",
    note: order.cancellationReason,
    updatedBy: customerId,
  });

  await order.save();

  await createNotification({
    userId: order.restaurant.owner,
    title: "Order Cancelled",
    message: `Order ${order.orderNumber} was cancelled by the customer.`,
    type: "ORDER",
    relatedOrder: order._id,
  });

  emitToRestaurant(order.restaurant._id, "order:status_updated", order);
  emitToOrder(order._id, "order:status_updated", order);

  return order;
};
