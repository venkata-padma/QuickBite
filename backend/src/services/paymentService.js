import crypto from "crypto";
import Razorpay from "razorpay";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import ApiError from "../utils/ApiError.js";
import { createNotification } from "./notificationService.js";
import { emitToOrder, emitToUser } from "../sockets/socket.js";

const getRazorpayClient = () => {
  const key_id = process.env.RAZORPAY_KEY_ID;
  const key_secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key_id || !key_secret) {
    return null;
  }
  return new Razorpay({ key_id, key_secret });
};

export const createPaymentSession = async ({ orderId, userId }) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, "Order not found");
  }
  if (order.customer.toString() !== userId.toString()) {
    throw new ApiError(403, "You can only initiate payment for your own order");
  }
  if (order.paymentStatus === "PAID") {
    throw new ApiError(400, "This order has already been paid");
  }
  if (["CANCELLED", "REJECTED"].includes(order.status)) {
    throw new ApiError(400, "Cannot pay for a cancelled or rejected order");
  }

  let payment = await Payment.findOne({ order: order._id });
  if (!payment) {
    payment = await Payment.create({
      order: order._id,
      user: userId,
      method: order.paymentMethod,
      amount: order.totalAmount,
      status: "PENDING",
    });
  }

  if (order.paymentMethod === "COD") {
    return {
      mode: "COD",
      payment,
      orderNumber: order.orderNumber,
      amount: order.totalAmount,
    };
  }

  if (order.paymentMethod === "SIMULATED") {
    return {
      mode: "SIMULATED",
      payment,
      orderNumber: order.orderNumber,
      amount: order.totalAmount,
      currency: payment.currency,
    };
  }

  // Razorpay test-mode integration
  const razorpay = getRazorpayClient();
  if (!razorpay) {
    throw new ApiError(
      503,
      "Razorpay keys are not configured in backend/.env. Use Cash on Delivery or Simulated Test Payment."
    );
  }

  const rzpOrder = await razorpay.orders.create({
    amount: Math.round(order.totalAmount * 100),
    currency: "INR",
    receipt: order.orderNumber,
  });

  payment.razorpayOrderId = rzpOrder.id;
  await payment.save();

  return {
    mode: "RAZORPAY",
    keyId: process.env.RAZORPAY_KEY_ID,
    razorpayOrderId: rzpOrder.id,
    amount: rzpOrder.amount,
    currency: rzpOrder.currency,
    orderNumber: order.orderNumber,
    payment,
  };
};

export const verifySimulatedPayment = async ({ orderId, userId, outcome, failureReason }) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, "Order not found");
  }
  if (order.customer.toString() !== userId.toString()) {
    throw new ApiError(403, "You can only verify payment for your own order");
  }
  if (order.paymentMethod !== "SIMULATED") {
    throw new ApiError(400, "Order payment method is not SIMULATED");
  }
  if (order.paymentStatus === "PAID") {
    throw new ApiError(400, "Duplicate payment rejected: order is already PAID");
  }

  const payment = await Payment.findOne({ order: order._id });
  if (!payment) {
    throw new ApiError(404, "Payment record not found");
  }

  if (outcome === "FAILED") {
    payment.status = "FAILED";
    payment.failureReason = failureReason || "Simulated test payment declined";
    await payment.save();

    order.paymentStatus = "FAILED";
    await order.save();

    emitToOrder(order._id, "payment:updated", { orderId: order._id, paymentStatus: "FAILED" });
    return { payment, order };
  }

  payment.status = "PAID";
  payment.transactionId = `SIM-${crypto.randomBytes(6).toString("hex").toUpperCase()}`;
  payment.paidAt = new Date();
  payment.failureReason = "";
  await payment.save();

  order.paymentStatus = "PAID";
  await order.save();

  await createNotification({
    userId: order.customer,
    title: "Payment Successful",
    message: `Payment of ₹${order.totalAmount} confirmed for order ${order.orderNumber}.`,
    type: "PAYMENT",
    relatedOrder: order._id,
  });

  emitToUser(order.customer, "payment:updated", { orderId: order._id, paymentStatus: "PAID" });
  emitToOrder(order._id, "payment:updated", { orderId: order._id, paymentStatus: "PAID" });

  return { payment, order };
};

export const verifyRazorpayPayment = async ({
  orderId,
  userId,
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
}) => {
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!secret) {
    throw new ApiError(503, "Razorpay secret key is not configured");
  }

  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, "Order not found");
  }
  if (order.customer.toString() !== userId.toString()) {
    throw new ApiError(403, "Unauthorized payment verification attempt");
  }
  if (order.paymentStatus === "PAID") {
    throw new ApiError(400, "Duplicate payment rejected: order is already PAID");
  }

  const payment = await Payment.findOne({ order: order._id });
  if (!payment || payment.razorpayOrderId !== razorpay_order_id) {
    throw new ApiError(400, "Razorpay order ID mismatch");
  }

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest("hex");

  if (expectedSignature !== razorpay_signature) {
    payment.status = "FAILED";
    payment.failureReason = "Invalid Razorpay signature";
    await payment.save();

    order.paymentStatus = "FAILED";
    await order.save();

    throw new ApiError(400, "Payment signature verification failed");
  }

  payment.status = "PAID";
  payment.razorpayPaymentId = razorpay_payment_id;
  payment.razorpaySignature = razorpay_signature;
  payment.transactionId = razorpay_payment_id;
  payment.paidAt = new Date();
  await payment.save();

  order.paymentStatus = "PAID";
  await order.save();

  await createNotification({
    userId: order.customer,
    title: "Payment Verified",
    message: `Razorpay payment verified for order ${order.orderNumber}.`,
    type: "PAYMENT",
    relatedOrder: order._id,
  });

  emitToUser(order.customer, "payment:updated", { orderId: order._id, paymentStatus: "PAID" });
  emitToOrder(order._id, "payment:updated", { orderId: order._id, paymentStatus: "PAID" });

  return { payment, order };
};
