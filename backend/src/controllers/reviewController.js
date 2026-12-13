import Restaurant from "../models/Restaurant.js";
import Review from "../models/Review.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const recalculateRestaurantRating = async (restaurantId) => {
  const stats = await Review.aggregate([
    { $match: { restaurant: restaurantId } },
    {
      $group: {
        _id: "$restaurant",
        avgRating: { $avg: "$rating" },
        numReviews: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Restaurant.findByIdAndUpdate(restaurantId, {
      rating: Number(stats[0].avgRating.toFixed(1)),
      numReviews: stats[0].numReviews,
    });
  } else {
    await Restaurant.findByIdAndUpdate(restaurantId, {
      rating: 0,
      numReviews: 0,
    });
  }
};

export const getRestaurantReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({ restaurant: req.params.restaurantId })
    .populate("customer", "name avatar")
    .sort({ createdAt: -1 });

  res.status(200).json(new ApiResponse(200, { reviews }, "Reviews fetched"));
});

export const createOrUpdateReview = asyncHandler(async (req, res) => {
  const { restaurantId, orderId, rating, comment } = req.body;

  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) throw new ApiError(404, "Restaurant not found");

  const review = await Review.findOneAndUpdate(
    { customer: req.user._id, restaurant: restaurant._id },
    {
      customer: req.user._id,
      restaurant: restaurant._id,
      order: orderId || null,
      rating,
      comment,
    },
    { new: true, upsert: true, runValidators: true }
  ).populate("customer", "name avatar");

  await recalculateRestaurantRating(restaurant._id);

  res.status(201).json(new ApiResponse(201, { review }, "Review saved"));
});

export const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, "Review not found");

  if (review.customer.toString() !== req.user._id.toString() && req.user.role !== "admin") {
    throw new ApiError(403, "You can only delete your own review");
  }

  const restaurantId = review.restaurant;
  await review.deleteOne();
  await recalculateRestaurantRating(restaurantId);

  res.status(200).json(new ApiResponse(200, null, "Review deleted"));
});
