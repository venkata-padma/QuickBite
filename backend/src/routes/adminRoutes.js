import express from "express";
import {
  getAdminStats,
  getAllDeliveriesAdmin,
  getAllOrdersAdmin,
  getAllPaymentsAdmin,
  getAllRestaurantsAdmin,
  getAllUsers,
  toggleUserSuspension,
  updateRestaurantAdmin,
} from "../controllers/adminController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.use(protect, authorizeRoles("admin"));

router.get("/stats", getAdminStats);
router.get("/users", getAllUsers);
router.patch("/users/:id/status", toggleUserSuspension);
router.get("/restaurants", getAllRestaurantsAdmin);
router.patch("/restaurants/:id", updateRestaurantAdmin);
router.get("/orders", getAllOrdersAdmin);
router.get("/payments", getAllPaymentsAdmin);
router.get("/deliveries", getAllDeliveriesAdmin);

export default router;
