import express from "express";
import {
  createAddress,
  deleteAddress,
  getAddresses,
  getProfile,
  getWishlist,
  toggleWishlist,
  updateAddress,
  updateProfile,
  uploadAvatar,
} from "../controllers/userController.js";
import { protect } from "../middleware/authMiddleware.js";
import { uploadImage } from "../middleware/uploadMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { addressSchema, updateProfileSchema } from "../validators/authValidator.js";

const router = express.Router();

router.use(protect);

router.get("/profile", getProfile);
router.put("/profile", validate(updateProfileSchema), updateProfile);
router.post("/avatar", uploadImage.single("avatar"), uploadAvatar);

router.get("/addresses", getAddresses);
router.post("/addresses", validate(addressSchema), createAddress);
router.put("/addresses/:id", validate(addressSchema.partial()), updateAddress);
router.delete("/addresses/:id", deleteAddress);

router.get("/wishlist", getWishlist);
router.post("/wishlist/:restaurantId", toggleWishlist);

export default router;
