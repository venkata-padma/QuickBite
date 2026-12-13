import express from "express";
import {
  createRestaurant,
  getMyRestaurant,
  getRestaurantAnalytics,
  getRestaurantById,
  getRestaurants,
  updateMyRestaurant,
  uploadRestaurantBanner,
  uploadRestaurantLogo,
} from "../controllers/restaurantController.js";
import { optionalAuth, protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { uploadImage } from "../middleware/uploadMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { restaurantSchema, updateRestaurantSchema } from "../validators/foodValidator.js";

const router = express.Router();

router.get("/", getRestaurants);

router.get("/owner/me", protect, authorizeRoles("restaurant_owner"), getMyRestaurant);
router.get(
  "/owner/analytics",
  protect,
  authorizeRoles("restaurant_owner"),
  getRestaurantAnalytics
);
router.post(
  "/",
  protect,
  authorizeRoles("restaurant_owner"),
  validate(restaurantSchema),
  createRestaurant
);
router.put(
  "/owner/me",
  protect,
  authorizeRoles("restaurant_owner"),
  validate(updateRestaurantSchema),
  updateMyRestaurant
);
router.post(
  "/owner/logo",
  protect,
  authorizeRoles("restaurant_owner"),
  uploadImage.single("logo"),
  uploadRestaurantLogo
);
router.post(
  "/owner/banner",
  protect,
  authorizeRoles("restaurant_owner"),
  uploadImage.single("banner"),
  uploadRestaurantBanner
);

router.get("/:id", optionalAuth, getRestaurantById);

export default router;
