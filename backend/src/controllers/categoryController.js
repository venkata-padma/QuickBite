import Category from "../models/Category.js";
import Food from "../models/Food.js";
import Restaurant from "../models/Restaurant.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

export const getCategories = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.restaurant) {
    filter.restaurant = req.query.restaurant;
  }
  const categories = await Category.find(filter)
    .populate("restaurant", "name")
    .sort({ sortOrder: 1, name: 1 });
  res.status(200).json(new ApiResponse(200, { categories }, "Categories fetched"));
});

export const getMyCategories = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) {
    throw new ApiError(404, "Please create your restaurant profile first");
  }
  const categories = await Category.find({ restaurant: restaurant._id }).sort({
    sortOrder: 1,
    name: 1,
  });
  res.status(200).json(new ApiResponse(200, { categories }, "Owner categories fetched"));
});

export const createCategory = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) {
    throw new ApiError(404, "Please create your restaurant profile first");
  }

  const category = await Category.create({
    ...req.body,
    restaurant: restaurant._id,
    slug: slugify(req.body.name),
  });

  res.status(201).json(new ApiResponse(201, { category }, "Category created"));
});

export const updateCategory = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) throw new ApiError(404, "Restaurant not found");

  const category = await Category.findOne({
    _id: req.params.id,
    restaurant: restaurant._id,
  });
  if (!category) throw new ApiError(404, "Category not found");

  if (req.body.name) {
    req.body.slug = slugify(req.body.name);
  }
  Object.assign(category, req.body);
  await category.save();

  res.status(200).json(new ApiResponse(200, { category }, "Category updated"));
});

export const deleteCategory = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) throw new ApiError(404, "Restaurant not found");

  const linkedFoods = await Food.countDocuments({
    category: req.params.id,
    restaurant: restaurant._id,
  });
  if (linkedFoods > 0) {
    throw new ApiError(
      400,
      "Cannot delete a category that still has food items. Move or delete the items first."
    );
  }

  const category = await Category.findOneAndDelete({
    _id: req.params.id,
    restaurant: restaurant._id,
  });
  if (!category) throw new ApiError(404, "Category not found");

  res.status(200).json(new ApiResponse(200, null, "Category deleted"));
});
