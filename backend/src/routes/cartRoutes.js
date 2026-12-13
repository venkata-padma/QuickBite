import express from "express";
import {
  addToCart,
  clearCart,
  getCart,
  removeCartItem,
  updateCartItem,
} from "../controllers/cartController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authorizeRoles } from "../middleware/roleMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { addToCartSchema, updateCartItemSchema } from "../validators/orderValidator.js";

const router = express.Router();

router.use(protect, authorizeRoles("customer"));

router.get("/", getCart);
router.post("/items", validate(addToCartSchema), addToCart);
router.patch("/items/:foodId", validate(updateCartItemSchema), updateCartItem);
router.delete("/items/:foodId", removeCartItem);
router.delete("/", clearCart);

export default router;
