import Address from "../models/Address.js";
import Restaurant from "../models/Restaurant.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { uploadBufferToCloudinary } from "../config/cloudinary.js";

export const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate(
    "wishlist",
    "name slug logo banner cuisineTypes rating estimatedDeliveryTime deliveryFee address isOpen"
  );
  res.status(200).json(new ApiResponse(200, { user }, "Profile fetched"));
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, vehicleType, vehicleNumber, isAvailable } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) throw new ApiError(404, "User not found");

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;

  if (user.role === "delivery_partner") {
    user.deliveryProfile = {
      vehicleType: vehicleType ?? user.deliveryProfile?.vehicleType ?? "Bike",
      vehicleNumber: vehicleNumber ?? user.deliveryProfile?.vehicleNumber ?? "",
      isAvailable: isAvailable ?? user.deliveryProfile?.isAvailable ?? true,
    };
  }

  await user.save();
  res.status(200).json(new ApiResponse(200, { user }, "Profile updated"));
});

export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "Please upload an image file");
  }
  const result = await uploadBufferToCloudinary(req.file.buffer, "quickbite/avatars");
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { avatar: result.secure_url },
    { new: true }
  );
  res.status(200).json(new ApiResponse(200, { user }, "Profile image uploaded"));
});

export const getAddresses = asyncHandler(async (req, res) => {
  const addresses = await Address.find({ user: req.user._id }).sort({
    isDefault: -1,
    createdAt: -1,
  });
  res.status(200).json(new ApiResponse(200, { addresses }, "Addresses fetched"));
});

export const createAddress = asyncHandler(async (req, res) => {
  if (req.body.isDefault) {
    await Address.updateMany({ user: req.user._id }, { isDefault: false });
  }
  const address = await Address.create({ ...req.body, user: req.user._id });
  res.status(201).json(new ApiResponse(201, { address }, "Address added"));
});

export const updateAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOne({ _id: req.params.id, user: req.user._id });
  if (!address) throw new ApiError(404, "Address not found");

  if (req.body.isDefault) {
    await Address.updateMany({ user: req.user._id }, { isDefault: false });
  }
  Object.assign(address, req.body);
  await address.save();

  res.status(200).json(new ApiResponse(200, { address }, "Address updated"));
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const address = await Address.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!address) throw new ApiError(404, "Address not found");
  res.status(200).json(new ApiResponse(200, null, "Address deleted"));
});

export const getWishlist = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate(
    "wishlist",
    "name slug logo banner cuisineTypes rating numReviews estimatedDeliveryTime deliveryFee address isOpen"
  );
  res.status(200).json(new ApiResponse(200, { wishlist: user.wishlist || [] }, "Wishlist fetched"));
});

export const toggleWishlist = asyncHandler(async (req, res) => {
  const { restaurantId } = req.params;
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) throw new ApiError(404, "Restaurant not found");

  const user = await User.findById(req.user._id);
  const exists = user.wishlist.some((id) => id.toString() === restaurantId);

  if (exists) {
    user.wishlist = user.wishlist.filter((id) => id.toString() !== restaurantId);
  } else {
    user.wishlist.push(restaurant._id);
  }

  await user.save();
  const updated = await User.findById(req.user._id).populate(
    "wishlist",
    "name slug logo banner cuisineTypes rating numReviews estimatedDeliveryTime deliveryFee address isOpen"
  );

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { wishlist: updated.wishlist, added: !exists },
        exists ? "Removed from wishlist" : "Added to wishlist"
      )
    );
});
