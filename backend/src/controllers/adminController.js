import User from "../models/User.js";
import Restaurant from "../models/Restaurant.js";
import Order from "../models/Order.js";
import Payment from "../models/Payment.js";
import Delivery from "../models/Delivery.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";

export const getAdminStats = asyncHandler(async (_req, res) => {
  const [
    totalUsers,
    totalCustomers,
    totalOwners,
    totalPartners,
    totalRestaurants,
    pendingRestaurants,
    totalOrders,
    deliveredOrders,
    ordersList,
    recentOrders,
  ] = await Promise.all([
    User.countDocuments(),
    User.countDocuments({ role: "customer" }),
    User.countDocuments({ role: "restaurant_owner" }),
    User.countDocuments({ role: "delivery_partner" }),
    Restaurant.countDocuments(),
    Restaurant.countDocuments({ isApproved: false }),
    Order.countDocuments(),
    Order.countDocuments({ status: "DELIVERED" }),
    Order.find({ status: "DELIVERED" }).select(
      "totalAmount commissionAmount subtotal createdAt"
    ),
    Order.find()
      .populate("customer", "name email")
      .populate("restaurant", "name")
      .sort({ createdAt: -1 })
      .limit(8),
  ]);

  const grossRevenue = Number(
    ordersList.reduce((sum, o) => sum + (o.totalAmount || 0), 0).toFixed(2)
  );
  const platformCommission = Number(
    ordersList.reduce((sum, o) => sum + (o.commissionAmount || 0), 0).toFixed(2)
  );

  // Build 7-day revenue series
  const dailyMap = new Map();
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    dailyMap.set(key, { date: key, revenue: 0, commission: 0, orders: 0 });
  }

  for (const order of ordersList) {
    const key = new Date(order.createdAt).toISOString().slice(0, 10);
    if (dailyMap.has(key)) {
      const entry = dailyMap.get(key);
      entry.revenue = Number((entry.revenue + (order.totalAmount || 0)).toFixed(2));
      entry.commission = Number(
        (entry.commission + (order.commissionAmount || 0)).toFixed(2)
      );
      entry.orders += 1;
    }
  }

  res.status(200).json(
    new ApiResponse(
      200,
      {
        summary: {
          totalUsers,
          totalCustomers,
          totalOwners,
          totalPartners,
          totalRestaurants,
          pendingRestaurants,
          totalOrders,
          deliveredOrders,
          grossRevenue,
          platformCommission,
        },
        revenueSeries: Array.from(dailyMap.values()),
        recentOrders,
      },
      "Admin dashboard statistics fetched"
    )
  );
});

export const getAllUsers = asyncHandler(async (req, res) => {
  const { role, search, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (search) {
    const regex = new RegExp(search.trim(), "i");
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));

  const [users, total] = await Promise.all([
    User.find(filter)
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    User.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        users,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
      },
      "Users fetched"
    )
  );
});

export const toggleUserSuspension = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, "User not found");
  if (user._id.toString() === req.user._id.toString()) {
    throw new ApiError(400, "Admins cannot suspend their own account");
  }

  if (req.body.isSuspended !== undefined) {
    user.isSuspended = Boolean(req.body.isSuspended);
  } else {
    user.isSuspended = !user.isSuspended;
  }

  await user.save();
  res.status(200).json(new ApiResponse(200, { user }, "User status updated"));
});

export const getAllRestaurantsAdmin = asyncHandler(async (req, res) => {
  const { approved, search } = req.query;
  const filter = {};
  if (approved === "true") filter.isApproved = true;
  if (approved === "false") filter.isApproved = false;
  if (search) filter.name = { $regex: new RegExp(search.trim(), "i") };

  const restaurants = await Restaurant.find(filter)
    .populate("owner", "name email phone isSuspended")
    .sort({ createdAt: -1 });

  res
    .status(200)
    .json(new ApiResponse(200, { restaurants }, "Restaurants fetched"));
});

export const updateRestaurantAdmin = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);
  if (!restaurant) throw new ApiError(404, "Restaurant not found");

  const { isApproved, isActive, commissionRate } = req.body;
  if (isApproved !== undefined) restaurant.isApproved = Boolean(isApproved);
  if (isActive !== undefined) restaurant.isActive = Boolean(isActive);
  if (commissionRate !== undefined) {
    const rate = Number(commissionRate);
    if (Number.isNaN(rate) || rate < 0 || rate > 50) {
      throw new ApiError(400, "Commission rate must be between 0 and 50%");
    }
    restaurant.commissionRate = rate;
  }

  await restaurant.save();
  res
    .status(200)
    .json(new ApiResponse(200, { restaurant }, "Restaurant updated by admin"));
});

export const getAllOrdersAdmin = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate("customer", "name email")
      .populate("restaurant", "name")
      .populate("deliveryPartner", "name phone")
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Order.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(
      200,
      {
        orders,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum),
        },
      },
      "All orders fetched"
    )
  );
});

export const getAllPaymentsAdmin = asyncHandler(async (_req, res) => {
  const payments = await Payment.find()
    .populate("user", "name email")
    .populate("order", "orderNumber status totalAmount")
    .sort({ createdAt: -1 })
    .limit(100);

  res.status(200).json(new ApiResponse(200, { payments }, "Payments fetched"));
});

export const getAllDeliveriesAdmin = asyncHandler(async (_req, res) => {
  const deliveries = await Delivery.find()
    .populate("order", "orderNumber status totalAmount")
    .populate("restaurant", "name")
    .populate("deliveryPartner", "name phone email deliveryProfile")
    .sort({ createdAt: -1 })
    .limit(100);

  res.status(200).json(new ApiResponse(200, { deliveries }, "Deliveries fetched"));
});
