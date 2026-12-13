import api from "./api.js";

export const restaurantService = {
  getRestaurants: async (params = {}) => {
    const { data } = await api.get("/restaurants", { params });
    return data.data;
  },
  getRestaurantById: async (id) => {
    const { data } = await api.get(`/restaurants/${id}`);
    return data.data;
  },
  getMyRestaurant: async () => {
    const { data } = await api.get("/restaurants/owner/me");
    return data.data.restaurant;
  },
  createRestaurant: async (payload) => {
    const { data } = await api.post("/restaurants", payload);
    return data.data.restaurant;
  },
  updateMyRestaurant: async (payload) => {
    const { data } = await api.put("/restaurants/owner/me", payload);
    return data.data.restaurant;
  },
  uploadLogo: async (file) => {
    const formData = new FormData();
    formData.append("logo", file);
    const { data } = await api.post("/restaurants/owner/logo", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data.data.restaurant;
  },
  uploadBanner: async (file) => {
    const formData = new FormData();
    formData.append("banner", file);
    const { data } = await api.post("/restaurants/owner/banner", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data.data.restaurant;
  },
  getOwnerAnalytics: async () => {
    const { data } = await api.get("/restaurants/owner/analytics");
    return data.data;
  },
  getReviews: async (restaurantId) => {
    const { data } = await api.get(`/reviews/restaurant/${restaurantId}`);
    return data.data.reviews;
  },
  saveReview: async (payload) => {
    const { data } = await api.post("/reviews", payload);
    return data.data.review;
  },
};
