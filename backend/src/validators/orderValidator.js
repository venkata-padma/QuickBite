import { z } from "zod";
import { ORDER_STATUSES } from "../models/Order.js";

export const addToCartSchema = z.object({
  foodId: z.string().min(1, "Food ID is required"),
  quantity: z.coerce.number().int().min(1).max(50).optional().default(1),
  replaceCart: z.boolean().optional().default(false),
});

export const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(0).max(50),
});

export const createOrderSchema = z.object({
  addressId: z.string().optional(),
  deliveryAddress: z
    .object({
      label: z.string().trim().optional().default("Home"),
      fullName: z.string().trim().min(2),
      phone: z.string().trim().min(7),
      street: z.string().trim().min(3),
      apartment: z.string().trim().optional().default(""),
      city: z.string().trim().min(2),
      state: z.string().trim().min(2),
      postalCode: z.string().trim().min(3),
      landmark: z.string().trim().optional().default(""),
    })
    .optional(),
  deliveryInstructions: z.string().trim().max(300).optional().default(""),
  paymentMethod: z.enum(["COD", "SIMULATED", "RAZORPAY"]),
  idempotencyKey: z.string().trim().min(6).max(120).optional(),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
  note: z.string().trim().max(250).optional().default(""),
});

export const cancelOrderSchema = z.object({
  reason: z.string().trim().max(250).optional().default("Cancelled by customer"),
});

export const verifySimulatedPaymentSchema = z.object({
  orderId: z.string().min(1, "Order ID is required"),
  outcome: z.enum(["SUCCESS", "FAILED"]).optional().default("SUCCESS"),
  failureReason: z.string().trim().max(250).optional(),
});

export const verifyRazorpayPaymentSchema = z.object({
  orderId: z.string().min(1, "Order ID is required"),
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export const createReviewSchema = z.object({
  restaurantId: z.string().min(1, "Restaurant ID is required"),
  orderId: z.string().optional(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().trim().max(1000).optional().default(""),
});
