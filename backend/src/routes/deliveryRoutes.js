import express from "express";
import {
  acceptDelivery,
  listAvailableDeliveries,
  listMyDeliveries,
  rejectDelivery,
  updateDeliveryProgress,
} from "../controllers/deliveryController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect, authorizeRoles("delivery_partner"));

router.get("/available", listAvailableDeliveries);
router.get("/my", listMyDeliveries);
router.post("/:id/accept", acceptDelivery);
router.post("/:id/reject", rejectDelivery);
router.patch("/:id/status", updateDeliveryProgress);

export default router;
