import express from "express";
import {
  cancelOrder,
  getMyOrders,
  getOrderById,
  getRestaurantOrders,
  placeOrder,
  updateOrderStatus,
} from "../controllers/orderController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import {
  cancelOrderSchema,
  createOrderSchema,
  updateOrderStatusSchema,
} from "../validators/orderValidator.js";

const router = express.Router();

router.use(protect);

router.post("/", authorizeRoles("customer"), validate(createOrderSchema), placeOrder);
router.get("/my", authorizeRoles("customer"), getMyOrders);
router.get("/restaurant", authorizeRoles("restaurant_owner"), getRestaurantOrders);
router.get("/:id", getOrderById);
router.patch(
  "/:id/status",
  authorizeRoles("restaurant_owner"),
  validate(updateOrderStatusSchema),
  updateOrderStatus
);
router.patch(
  "/:id/cancel",
  authorizeRoles("customer"),
  validate(cancelOrderSchema),
  cancelOrder
);

export default router;
