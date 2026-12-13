import express from "express";
import {
  createCategory,
  deleteCategory,
  getCategories,
  getMyCategories,
  updateCategory,
} from "../controllers/categoryController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { categorySchema } from "../validators/foodValidator.js";

const router = express.Router();

router.get("/", getCategories);

router.get("/owner/me", protect, authorizeRoles("restaurant_owner"), getMyCategories);
router.post(
  "/",
  protect,
  authorizeRoles("restaurant_owner"),
  validate(categorySchema),
  createCategory
);
router.patch(
  "/:id",
  protect,
  authorizeRoles("restaurant_owner"),
  validate(categorySchema.partial()),
  updateCategory
);
router.delete("/:id", protect, authorizeRoles("restaurant_owner"), deleteCategory);

export default router;
