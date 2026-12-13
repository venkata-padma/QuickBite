import express from "express";
import {
  getOrderPayment,
  initiatePayment,
  verifyRazorpay,
  verifySimulated,
} from "../controllers/paymentController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import {
  verifyRazorpayPaymentSchema,
  verifySimulatedPaymentSchema,
} from "../validators/orderValidator.js";

const router = express.Router();

router.use(protect);

router.post("/create/:orderId", authorizeRoles("customer"), initiatePayment);
router.post(
  "/verify-simulated",
  authorizeRoles("customer"),
  validate(verifySimulatedPaymentSchema),
  verifySimulated
);
router.post(
  "/verify-razorpay",
  authorizeRoles("customer"),
  validate(verifyRazorpayPaymentSchema),
  verifyRazorpay
);
router.get("/order/:orderId", getOrderPayment);

export default router;
