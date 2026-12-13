import Cart from "../models/Cart.js";
import Food from "../models/Food.js";
import Restaurant from "../models/Restaurant.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { calculateCartSummary } from "../services/orderService.js";

const loadPopulatedCart = async (userId) => {
  const cart = await Cart.findOne({ user: userId })
    .populate("restaurant", "name slug logo deliveryFee minOrderAmount estimatedDeliveryTime isOpen")
    .populate("items.food", "name price discountPrice image isAvailable isVeg");

  if (!cart) {
    return {
      cart: { restaurant: null, items: [] },
      summary: { subtotal: 0, deliveryFee: 0, tax: 0, totalAmount: 0 },
    };
  }

  // Strip deleted foods if any
  cart.items = cart.items.filter((item) => item.food !== null);
  if (cart.items.length === 0) {
    cart.restaurant = null;
  }

  return {
    cart,
    summary: calculateCartSummary(cart),
  };
};

export const getCart = asyncHandler(async (req, res) => {
  const data = await loadPopulatedCart(req.user._id);
  res.status(200).json(new ApiResponse(200, data, "Cart fetched"));
});

export const addToCart = asyncHandler(async (req, res) => {
  const { foodId, quantity, replaceCart } = req.body;

  const food = await Food.findById(foodId);
  if (!food) throw new ApiError(404, "Food item not found");
  if (!food.isAvailable) throw new ApiError(400, "This food item is currently unavailable");

  const restaurant = await Restaurant.findById(food.restaurant);
  if (!restaurant || !restaurant.isApproved || !restaurant.isActive) {
    throw new ApiError(400, "This restaurant is currently unavailable");
  }
  if (!restaurant.isOpen) {
    throw new ApiError(400, `${restaurant.name} is currently closed`);
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = new Cart({
      user: req.user._id,
      restaurant: restaurant._id,
      items: [],
    });
  }

  const hasExistingDifferentRestaurant =
    cart.items.length > 0 &&
    cart.restaurant &&
    cart.restaurant.toString() !== restaurant._id.toString();

  if (hasExistingDifferentRestaurant && !replaceCart) {
    const currentRest = await Restaurant.findById(cart.restaurant).select("name");
    return res.status(409).json({
      success: false,
      statusCode: 409,
      message: `Your cart contains items from ${currentRest?.name || "another restaurant"}. Clear cart to add items from ${restaurant.name}?`,
      data: {
        requiresReplace: true,
        currentRestaurantName: currentRest?.name || "",
        newRestaurantName: restaurant.name,
      },
    });
  }

  if (hasExistingDifferentRestaurant && replaceCart) {
    cart.items = [];
    cart.restaurant = restaurant._id;
  }

  if (!cart.restaurant) {
    cart.restaurant = restaurant._id;
  }

  const existingItem = cart.items.find((item) => item.food.toString() === food._id.toString());
  if (existingItem) {
    existingItem.quantity = Math.min(50, existingItem.quantity + quantity);
  } else {
    cart.items.push({ food: food._id, quantity });
  }

  await cart.save();
  const data = await loadPopulatedCart(req.user._id);
  res.status(200).json(new ApiResponse(200, data, "Item added to cart"));
});

export const updateCartItem = asyncHandler(async (req, res) => {
  const { foodId } = req.params;
  const { quantity } = req.body;

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, "Cart not found");

  const idx = cart.items.findIndex((item) => item.food.toString() === foodId);
  if (idx === -1) throw new ApiError(404, "Item not found in cart");

  if (quantity <= 0) {
    cart.items.splice(idx, 1);
  } else {
    cart.items[idx].quantity = quantity;
  }

  if (cart.items.length === 0) {
    cart.restaurant = null;
  }

  await cart.save();
  const data = await loadPopulatedCart(req.user._id);
  res.status(200).json(new ApiResponse(200, data, "Cart updated"));
});

export const removeCartItem = asyncHandler(async (req, res) => {
  const { foodId } = req.params;
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) throw new ApiError(404, "Cart not found");

  cart.items = cart.items.filter((item) => item.food.toString() !== foodId);
  if (cart.items.length === 0) {
    cart.restaurant = null;
  }

  await cart.save();
  const data = await loadPopulatedCart(req.user._id);
  res.status(200).json(new ApiResponse(200, data, "Item removed from cart"));
});

export const clearCart = asyncHandler(async (req, res) => {
  await Cart.findOneAndUpdate(
    { user: req.user._id },
    { restaurant: null, items: [] },
    { upsert: true }
  );

  res.status(200).json(
    new ApiResponse(
      200,
      {
        cart: { restaurant: null, items: [] },
        summary: { subtotal: 0, deliveryFee: 0, tax: 0, totalAmount: 0 },
      },
      "Cart cleared"
    )
  );
});
