import Food from "../models/Food.js";
import Category from "../models/Category.js";
import Restaurant from "../models/Restaurant.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { uploadBufferToCloudinary } from "../config/cloudinary.js";

export const getFoods = asyncHandler(async (req, res) => {
  const {
    search,
    restaurant,
    category,
    categoryName,
    minPrice,
    maxPrice,
    minRating,
    isVeg,
    popular,
    availableOnly = "true",
    sort = "popular",
    page = 1,
    limit = 16,
  } = req.query;

  const filter = {};

  if (restaurant) {
    filter.restaurant = restaurant;
  } else {
    // Only return foods from approved, active restaurants on global search
    const activeRestaurants = await Restaurant.find({
      isApproved: true,
      isActive: true,
    }).select("_id");
    filter.restaurant = { $in: activeRestaurants.map((r) => r._id) };
  }

  if (category) {
    filter.category = category;
  } else if (categoryName) {
    const matchedCategories = await Category.find({
      name: { $regex: new RegExp(categoryName.trim(), "i") },
    }).select("_id");
    filter.category = { $in: matchedCategories.map((c) => c._id) };
  }

  if (search) {
    const regex = new RegExp(search.trim(), "i");
    filter.$or = [{ name: regex }, { description: regex }, { tags: regex }];
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined && minPrice !== "") filter.price.$gte = Number(minPrice);
    if (maxPrice !== undefined && maxPrice !== "") filter.price.$lte = Number(maxPrice);
  }

  if (minRating) {
    filter.rating = { $gte: Number(minRating) };
  }
  if (isVeg === "true") {
    filter.isVeg = true;
  }
  if (popular === "true") {
    filter.isPopular = true;
  }
  if (availableOnly === "true") {
    filter.isAvailable = true;
  }

  const sortMap = {
    popular: { totalOrdered: -1, rating: -1 },
    rating: { rating: -1, totalOrdered: -1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    newest: { createdAt: -1 },
  };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 16));
  const skip = (pageNum - 1) * limitNum;

  const [foods, total] = await Promise.all([
    Food.find(filter)
      .populate("restaurant", "name slug logo rating deliveryFee estimatedDeliveryTime isOpen")
      .populate("category", "name slug")
      .sort(sortMap[sort] || sortMap.popular)
      .skip(skip)
      .limit(limitNum),
    Food.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        foods,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
      },
      "Food items fetched"
    )
  );
});

export const getMyFoods = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) {
    throw new ApiError(404, "Please create your restaurant profile first");
  }

  const foods = await Food.find({ restaurant: restaurant._id })
    .populate("category", "name slug")
    .sort({ createdAt: -1 });

  res.status(200).json(new ApiResponse(200, { foods }, "Owner foods fetched"));
});

export const getFoodById = asyncHandler(async (req, res) => {
  const food = await Food.findById(req.params.id)
    .populate("restaurant", "name slug logo rating deliveryFee estimatedDeliveryTime isOpen")
    .populate("category", "name slug");
  if (!food) throw new ApiError(404, "Food item not found");

  res.status(200).json(new ApiResponse(200, { food }, "Food item fetched"));
});

export const createFood = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) {
    throw new ApiError(404, "Please create your restaurant profile first");
  }

  const category = await Category.findOne({
    _id: req.body.category,
    restaurant: restaurant._id,
  });
  if (!category) {
    throw new ApiError(404, "Category not found for your restaurant");
  }

  const food = await Food.create({
    ...req.body,
    restaurant: restaurant._id,
  });

  const populated = await Food.findById(food._id).populate("category", "name slug");
  res.status(201).json(new ApiResponse(201, { food: populated }, "Food item created"));
});

export const updateFood = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) throw new ApiError(404, "Restaurant not found");

  const food = await Food.findOne({
    _id: req.params.id,
    restaurant: restaurant._id,
  });
  if (!food) throw new ApiError(404, "Food item not found");

  if (req.body.category) {
    const category = await Category.findOne({
      _id: req.body.category,
      restaurant: restaurant._id,
    });
    if (!category) throw new ApiError(404, "Category not found for your restaurant");
  }

  Object.assign(food, req.body);
  await food.save();

  const populated = await Food.findById(food._id).populate("category", "name slug");
  res.status(200).json(new ApiResponse(200, { food: populated }, "Food item updated"));
});

export const toggleFoodAvailability = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) throw new ApiError(404, "Restaurant not found");

  const food = await Food.findOne({
    _id: req.params.id,
    restaurant: restaurant._id,
  });
  if (!food) throw new ApiError(404, "Food item not found");

  food.isAvailable = !food.isAvailable;
  await food.save();

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { food },
        `Food marked as ${food.isAvailable ? "available" : "unavailable"}`
      )
    );
});

export const uploadFoodImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "Please upload a food image");
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) throw new ApiError(404, "Restaurant not found");

  const food = await Food.findOne({
    _id: req.params.id,
    restaurant: restaurant._id,
  });
  if (!food) throw new ApiError(404, "Food item not found");

  const result = await uploadBufferToCloudinary(req.file.buffer, "quickbite/foods");
  food.image = result.secure_url;
  await food.save();

  res.status(200).json(new ApiResponse(200, { food }, "Food image uploaded"));
});

export const deleteFood = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) throw new ApiError(404, "Restaurant not found");

  const food = await Food.findOneAndDelete({
    _id: req.params.id,
    restaurant: restaurant._id,
  });
  if (!food) throw new ApiError(404, "Food item not found");

  res.status(200).json(new ApiResponse(200, null, "Food item deleted"));
});
