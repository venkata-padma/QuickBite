import express from "express";
import {
  createOrUpdateReview,
  deleteReview,
  getRestaurantReviews,
} from "../controllers/reviewController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { createReviewSchema } from "../validators/orderValidator.js";

const router = express.Router();

router.get("/restaurant/:restaurantId", getRestaurantReviews);
router.post(
  "/",
  protect,
  authorizeRoles("customer"),
  validate(createReviewSchema),
  createOrUpdateReview
);
router.delete(
  "/:id",
  protect,
  authorizeRoles("customer", "admin"),
  deleteReview
);

export default router;
