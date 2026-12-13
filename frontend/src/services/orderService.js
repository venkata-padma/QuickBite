import api from "./api.js";

export const orderService = {
  getCart: async () => {
    const { data } = await api.get("/cart");
    return data.data;
  },
  addToCart: async (payload) => {
    const { data } = await api.post("/cart/items", payload);
    return data.data;
  },
  updateCartItem: async (foodId, quantity) => {
    const { data } = await api.patch(`/cart/items/${foodId}`, { quantity });
    return data.data;
  },
  removeCartItem: async (foodId) => {
    const { data } = await api.delete(`/cart/items/${foodId}`);
    return data.data;
  },
  clearCart: async () => {
    const { data } = await api.delete("/cart");
    return data.data;
  },
  placeOrder: async (payload) => {
    const { data } = await api.post("/orders", payload);
    return data.data;
  },
  getMyOrders: async (params = {}) => {
    const { data } = await api.get("/orders/my", { params });
    return data.data;
  },
  getRestaurantOrders: async (params = {}) => {
    const { data } = await api.get("/orders/restaurant", { params });
    return data.data;
  },
  getOrderById: async (id) => {
    const { data } = await api.get(`/orders/${id}`);
    return data.data.order;
  },
  updateOrderStatus: async (id, payload) => {
    const { data } = await api.patch(`/orders/${id}/status`, payload);
    return data.data.order;
  },
  cancelOrder: async (id, reason) => {
    const { data } = await api.patch(`/orders/${id}/cancel`, { reason });
    return data.data.order;
  },
  // Delivery partner APIs
  getAvailableDeliveries: async () => {
    const { data } = await api.get("/deliveries/available");
    return data.data.deliveries;
  },
  getMyDeliveries: async (status) => {
    const { data } = await api.get("/deliveries/my", {
      params: status ? { status } : {},
    });
    return data.data;
  },
  acceptDelivery: async (id) => {
    const { data } = await api.post(`/deliveries/${id}/accept`);
    return data.data.delivery;
  },
  rejectDelivery: async (id) => {
    await api.post(`/deliveries/${id}/reject`);
  },
  updateDeliveryStatus: async (id, status) => {
    const { data } = await api.patch(`/deliveries/${id}/status`, { status });
    return data.data;
  },
  // Notifications
  getNotifications: async () => {
    const { data } = await api.get("/notifications");
    return data.data;
  },
  markNotificationRead: async (id) => {
    await api.patch(`/notifications/${id}/read`);
  },
  markAllNotificationsRead: async () => {
    await api.patch("/notifications/read-all");
  },
  // Admin APIs
  getAdminStats: async () => {
    const { data } = await api.get("/admin/stats");
    return data.data;
  },
  getAdminUsers: async (params = {}) => {
    const { data } = await api.get("/admin/users", { params });
    return data.data;
  },
  toggleUserSuspension: async (id, isSuspended) => {
    const { data } = await api.patch(`/admin/users/${id}/status`, { isSuspended });
    return data.data.user;
  },
  getAdminRestaurants: async (params = {}) => {
    const { data } = await api.get("/admin/restaurants", { params });
    return data.data.restaurants;
  },
  updateAdminRestaurant: async (id, payload) => {
    const { data } = await api.patch(`/admin/restaurants/${id}`, payload);
    return data.data.restaurant;
  },
  getAdminOrders: async (params = {}) => {
    const { data } = await api.get("/admin/orders", { params });
    return data.data;
  },
  getAdminPayments: async () => {
    const { data } = await api.get("/admin/payments");
    return data.data.payments;
  },
  getAdminDeliveries: async () => {
    const { data } = await api.get("/admin/deliveries");
    return data.data.deliveries;
  },
};
