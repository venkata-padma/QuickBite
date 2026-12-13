import express from "express";
import {
  createFood,
  deleteFood,
  getFoodById,
  getFoods,
  getMyFoods,
  toggleFoodAvailability,
  updateFood,
  uploadFoodImage,
} from "../controllers/foodController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { uploadImage } from "../middleware/uploadMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { foodSchema, updateFoodSchema } from "../validators/foodValidator.js";

const router = express.Router();

router.get("/", getFoods);
router.get("/owner/me", protect, authorizeRoles("restaurant_owner"), getMyFoods);
router.get("/:id", getFoodById);

router.post("/", protect, authorizeRoles("restaurant_owner"), validate(foodSchema), createFood);
router.put(
  "/:id",
  protect,
  authorizeRoles("restaurant_owner"),
  validate(updateFoodSchema),
  updateFood
);
router.patch(
  "/:id/availability",
  protect,
  authorizeRoles("restaurant_owner"),
  toggleFoodAvailability
);
router.post(
  "/:id/image",
  protect,
  authorizeRoles("restaurant_owner"),
  uploadImage.single("image"),
  uploadFoodImage
);
router.delete("/:id", protect, authorizeRoles("restaurant_owner"), deleteFood);

export default router;
