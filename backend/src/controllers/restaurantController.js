import Restaurant from "../models/Restaurant.js";
import Category from "../models/Category.js";
import Food from "../models/Food.js";
import Order from "../models/Order.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import { uploadBufferToCloudinary } from "../config/cloudinary.js";

const buildSlug = (name) =>
  `${name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`;

export const getRestaurants = asyncHandler(async (req, res) => {
  const {
    search,
    cuisine,
    city,
    minRating,
    isOpen,
    sort = "rating",
    page = 1,
    limit = 12,
  } = req.query;

  const filter = { isApproved: true, isActive: true };

  if (search) {
    const regex = new RegExp(search.trim(), "i");
    filter.$or = [{ name: regex }, { description: regex }, { cuisineTypes: regex }];
  }
  if (cuisine) {
    filter.cuisineTypes = { $regex: new RegExp(cuisine.trim(), "i") };
  }
  if (city) {
    filter["address.city"] = { $regex: new RegExp(city.trim(), "i") };
  }
  if (minRating) {
    filter.rating = { $gte: Number(minRating) };
  }
  if (isOpen === "true") {
    filter.isOpen = true;
  }

  const sortMap = {
    rating: { rating: -1, numReviews: -1 },
    popular: { totalOrders: -1, rating: -1 },
    deliveryFee: { deliveryFee: 1 },
    newest: { createdAt: -1 },
  };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [restaurants, total] = await Promise.all([
    Restaurant.find(filter)
      .sort(sortMap[sort] || sortMap.rating)
      .skip(skip)
      .limit(limitNum),
    Restaurant.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        restaurants,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
      },
      "Restaurants fetched"
    )
  );
});

export const getRestaurantById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const query = id.match(/^[0-9a-fA-F]{24}$/) ? { _id: id } : { slug: id };
  const restaurant = await Restaurant.findOne(query);

  if (!restaurant || (!restaurant.isApproved && req.user?.role !== "admin" && restaurant.owner.toString() !== req.user?._id?.toString())) {
    throw new ApiError(404, "Restaurant not found");
  }

  const [categories, foods] = await Promise.all([
    Category.find({ restaurant: restaurant._id, isActive: true }).sort({ sortOrder: 1, name: 1 }),
    Food.find({ restaurant: restaurant._id })
      .populate("category", "name slug")
      .sort({ isPopular: -1, createdAt: -1 }),
  ]);

  res
    .status(200)
    .json(
      new ApiResponse(
        200,
        { restaurant, categories, foods },
        "Restaurant details fetched"
      )
    );
});

export const getMyRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  res
    .status(200)
    .json(new ApiResponse(200, { restaurant }, "Owner restaurant fetched"));
});

export const createRestaurant = asyncHandler(async (req, res) => {
  const existing = await Restaurant.findOne({ owner: req.user._id });
  if (existing) {
    throw new ApiError(409, "You already have a registered restaurant");
  }

  const restaurant = await Restaurant.create({
    ...req.body,
    owner: req.user._id,
    slug: buildSlug(req.body.name),
    isApproved: false,
  });

  res
    .status(201)
    .json(
      new ApiResponse(
        201,
        { restaurant },
        "Restaurant created and submitted for admin approval"
      )
    );
});

export const updateMyRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) {
    throw new ApiError(404, "Restaurant not found");
  }

  // Owners cannot self-approve or alter platform commission rates
  const restricted = ["isApproved", "commissionRate", "owner", "rating", "numReviews"];
  for (const field of restricted) {
    delete req.body[field];
  }

  Object.assign(restaurant, req.body);
  await restaurant.save();

  res
    .status(200)
    .json(new ApiResponse(200, { restaurant }, "Restaurant updated"));
});

export const uploadRestaurantLogo = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "Please upload a logo image");
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) throw new ApiError(404, "Restaurant not found");

  const result = await uploadBufferToCloudinary(req.file.buffer, "quickbite/restaurants/logos");
  restaurant.logo = result.secure_url;
  await restaurant.save();

  res.status(200).json(new ApiResponse(200, { restaurant }, "Logo uploaded"));
});

export const uploadRestaurantBanner = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "Please upload a banner image");
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) throw new ApiError(404, "Restaurant not found");

  const result = await uploadBufferToCloudinary(req.file.buffer, "quickbite/restaurants/banners");
  restaurant.banner = result.secure_url;
  await restaurant.save();

  res.status(200).json(new ApiResponse(200, { restaurant }, "Banner uploaded"));
});

export const getRestaurantAnalytics = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findOne({ owner: req.user._id });
  if (!restaurant) throw new ApiError(404, "Restaurant not found");

  const orders = await Order.find({ restaurant: restaurant._id }).sort({ createdAt: -1 });

  const deliveredOrders = orders.filter((o) => o.status === "DELIVERED");
  const totalRevenue = Number(
    deliveredOrders.reduce((sum, o) => sum + (o.restaurantEarnings || 0), 0).toFixed(2)
  );
  const grossSales = Number(
    deliveredOrders.reduce((sum, o) => sum + (o.subtotal || 0), 0).toFixed(2)
  );

  const statusBreakdown = orders.reduce((acc, o) => {
    acc[o.status] = (acc[o.status] || 0) + 1;
    return acc;
  }, {});

  // Last 7 days daily sales chart
  const dailyMap = new Map();
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    dailyMap.set(key, { date: key, revenue: 0, orders: 0 });
  }

  for (const order of deliveredOrders) {
    const key = new Date(order.createdAt).toISOString().slice(0, 10);
    if (dailyMap.has(key)) {
      const entry = dailyMap.get(key);
      entry.revenue = Number((entry.revenue + (order.restaurantEarnings || 0)).toFixed(2));
      entry.orders += 1;
    }
  }

  const topFoods = await Food.find({ restaurant: restaurant._id })
    .sort({ totalOrdered: -1 })
    .limit(5)
    .select("name price totalOrdered image isAvailable");

  res.status(200).json(
    new ApiResponse(
      200,
      {
        summary: {
          totalOrders: orders.length,
          deliveredOrders: deliveredOrders.length,
          pendingOrders: orders.filter((o) => o.status === "PENDING").length,
          grossSales,
          totalRevenue,
          rating: restaurant.rating,
        },
        statusBreakdown,
        dailySales: Array.from(dailyMap.values()),
        topFoods,
      },
      "Restaurant analytics fetched"
    )
  );
});
