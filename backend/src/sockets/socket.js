import { Server } from "socket.io";
import { verifyAccessToken } from "../utils/generateToken.js";
import User from "../models/User.js";
import Order from "../models/Order.js";
import Restaurant from "../models/Restaurant.js";

let ioInstance = null;

/**
 * Initializes Socket.IO with JWT authentication and room-level authorization.
 */
export const initSocket = (httpServer) => {
  ioInstance = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      credentials: true,
    },
  });

  ioInstance.use(async (socket, next) => {
    try {
      const rawToken =
        socket.handshake.auth?.token ||
        socket.handshake.headers?.authorization?.replace("Bearer ", "");

      if (!rawToken) {
        return next(new Error("Authentication token required"));
      }

      const decoded = verifyAccessToken(rawToken);
      const user = await User.findById(decoded.id);
      if (!user || !user.isActive || user.isSuspended) {
        return next(new Error("Unauthorized user"));
      }

      socket.user = {
        id: user._id.toString(),
        role: user.role,
        name: user.name,
      };
      next();
    } catch {
      next(new Error("Invalid or expired socket token"));
    }
  });

  ioInstance.on("connection", async (socket) => {
    const { id: userId, role } = socket.user;

    // Personal room for user notifications & customer order updates
    socket.join(`user:${userId}`);

    if (role === "delivery_partner") {
      socket.join("role:delivery_partner");
    }

    if (role === "admin") {
      socket.join("role:admin");
    }

    if (role === "restaurant_owner") {
      const restaurant = await Restaurant.findOne({ owner: userId }).select("_id");
      if (restaurant) {
        socket.join(`restaurant:${restaurant._id.toString()}`);
      }
    }

    socket.on("join:order", async (orderId) => {
      if (!orderId) return;
      const order = await Order.findById(orderId).populate("restaurant", "owner");
      if (!order) return;

      const isCustomer = order.customer.toString() === userId;
      const isPartner = order.deliveryPartner?.toString() === userId;
      const isOwner = order.restaurant?.owner?.toString() === userId;
      const isAdmin = role === "admin";

      if (isCustomer || isPartner || isOwner || isAdmin) {
        socket.join(`order:${orderId}`);
      }
    });

    socket.on("leave:order", (orderId) => {
      if (orderId) {
        socket.leave(`order:${orderId}`);
      }
    });

    socket.on("join:restaurant", async (restaurantId) => {
      if (!restaurantId) return;
      if (role === "admin") {
        socket.join(`restaurant:${restaurantId}`);
        return;
      }
      const restaurant = await Restaurant.findById(restaurantId).select("owner");
      if (restaurant && restaurant.owner.toString() === userId) {
        socket.join(`restaurant:${restaurantId}`);
      }
    });
  });

  return ioInstance;
};

export const getIO = () => ioInstance;

export const emitToUser = (userId, event, payload) => {
  if (!ioInstance || !userId) return;
  ioInstance.to(`user:${userId.toString()}`).emit(event, payload);
};

export const emitToRestaurant = (restaurantId, event, payload) => {
  if (!ioInstance || !restaurantId) return;
  ioInstance.to(`restaurant:${restaurantId.toString()}`).emit(event, payload);
};

export const emitToOrder = (orderId, event, payload) => {
  if (!ioInstance || !orderId) return;
  ioInstance.to(`order:${orderId.toString()}`).emit(event, payload);
};

export const emitToDeliveryPartners = (event, payload) => {
  if (!ioInstance) return;
  ioInstance.to("role:delivery_partner").emit(event, payload);
};
