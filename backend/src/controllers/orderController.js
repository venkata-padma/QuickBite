import Order from "../models/Order.js";
import Restaurant from "../models/Restaurant.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  cancelOrderByCustomer,
  placeOrderFromCart,
  updateOrderStatusByOwner,
} from "../services/orderService.js";

export const placeOrder = asyncHandler(async (req, res) => {
  const { order, duplicate } = await placeOrderFromCart({
    user: req.user,
    addressId: req.body.addressId,
    deliveryAddress: req.body.deliveryAddress,
    deliveryInstructions: req.body.deliveryInstructions,
    paymentMethod: req.body.paymentMethod,
    idempotencyKey: req.body.idempotencyKey || req.headers["idempotency-key"],
  });

  res
    .status(duplicate ? 200 : 201)
    .json(
      new ApiResponse(
        duplicate ? 200 : 201,
        { order, duplicate },
        duplicate ? "Order already placed" : "Order placed successfully"
      )
    );
});

export const getMyOrders = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  const filter = { customer: req.user._id };
  if (status) filter.status = status;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 10));

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate("restaurant", "name slug logo phone estimatedDeliveryTime")
      .populate("deliveryPartner", "name phone deliveryProfile")
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Order.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        orders,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
      },
      "Customer orders fetched"
    )
  );
});

export const getRestaurantOrders = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) {
    throw new ApiError(404, "Restaurant profile not found");
  }

  const { status, page = 1, limit = 20 } = req.query;
  const filter = { restaurant: restaurant._id };
  if (status) filter.status = status;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate("customer", "name email phone")
      .populate("deliveryPartner", "name phone deliveryProfile")
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Order.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        orders,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
      },
      "Restaurant orders fetched"
    )
  );
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate("restaurant", "name slug logo phone address owner estimatedDeliveryTime")
    .populate("customer", "name email phone")
    .populate("deliveryPartner", "name phone deliveryProfile");

  if (!order) throw new ApiError(404, "Order not found");

  const userId = req.user._id.toString();
  const isCustomer = order.customer._id.toString() === userId;
  const isOwner = order.restaurant?.owner?.toString() === userId;
  const isPartner = order.deliveryPartner?._id?.toString() === userId;
  const isAdmin = req.user.role === "admin";

  if (!isCustomer && !isOwner && !isPartner && !isAdmin) {
    throw new ApiError(403, "You are not authorized to view this order");
  }

  res.status(200).json(new ApiResponse(200, { order }, "Order fetched"));
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await updateOrderStatusByOwner({
    orderId: req.params.id,
    ownerId: req.user._id,
    status: req.body.status,
    note: req.body.note,
  });

  res.status(200).json(new ApiResponse(200, { order }, "Order status updated"));
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const order = await cancelOrderByCustomer({
    orderId: req.params.id,
    customerId: req.user._id,
    reason: req.body.reason,
  });

  res.status(200).json(new ApiResponse(200, { order }, "Order cancelled"));
});
