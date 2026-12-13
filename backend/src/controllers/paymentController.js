import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  createPaymentSession,
  verifyRazorpayPayment,
  verifySimulatedPayment,
} from "../services/paymentService.js";

export const initiatePayment = asyncHandler(async (req, res) => {
  const result = await createPaymentSession({
    orderId: req.params.orderId,
    userId: req.user._id,
  });

  res.status(200).json(new ApiResponse(200, result, "Payment session created"));
});

export const verifySimulated = asyncHandler(async (req, res) => {
  const result = await verifySimulatedPayment({
    orderId: req.body.orderId,
    userId: req.user._id,
    outcome: req.body.outcome,
    failureReason: req.body.failureReason,
  });

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        result,
        result.payment.status === "PAID"
          ? "Simulated payment completed"
          : "Simulated payment marked as failed"
      )
    );
});

export const verifyRazorpay = asyncHandler(async (req, res) => {
  const result = await verifyRazorpayPayment({
    ...req.body,
    userId: req.user._id,
  });

  res.status(200).json(new ApiResponse(200, result, "Razorpay payment verified"));
});

export const getOrderPayment = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.orderId).populate("restaurant", "owner");
  if (!order) throw new ApiError(404, "Order not found");

  const userId = req.user._id.toString();
  if (
    order.customer.toString() !== userId &&
    order.restaurant?.owner?.toString() !== userId &&
    req.user.role !== "admin"
  ) {
    throw new ApiError(403, "Unauthorized access to payment details");
  }

  const payment = await Payment.findOne({ order: order._id });
  res.status(200).json(new ApiResponse(200, { payment }, "Payment fetched"));
});
