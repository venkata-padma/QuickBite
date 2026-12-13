import api from "./api.js";

export const authService = {
  register: async (payload) => {
    const { data } = await api.post("/auth/register", payload);
    return data.data;
  },
  login: async (payload) => {
    const { data } = await api.post("/auth/login", payload);
    return data.data;
  },
  refresh: async () => {
    const { data } = await api.post("/auth/refresh");
    return data.data;
  },
  logout: async () => {
    await api.post("/auth/logout");
  },
  getMe: async () => {
    const { data } = await api.get("/auth/me");
    return data.data;
  },
  forgotPassword: async (email) => {
    const { data } = await api.post("/auth/forgot-password", { email });
    return data.data;
  },
  resetPassword: async (payload) => {
    const { data } = await api.post("/auth/reset-password", payload);
    return data;
  },
  getProfile: async () => {
    const { data } = await api.get("/users/profile");
    return data.data;
  },
  updateProfile: async (payload) => {
    const { data } = await api.put("/users/profile", payload);
    return data.data;
  },
  uploadAvatar: async (file) => {
    const formData = new FormData();
    formData.append("avatar", file);
    const { data } = await api.post("/users/avatar", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data.data;
  },
  getAddresses: async () => {
    const { data } = await api.get("/users/addresses");
    return data.data.addresses;
  },
  createAddress: async (payload) => {
    const { data } = await api.post("/users/addresses", payload);
    return data.data.address;
  },
  updateAddress: async (id, payload) => {
    const { data } = await api.put(`/users/addresses/${id}`, payload);
    return data.data.address;
  },
  deleteAddress: async (id) => {
    await api.delete(`/users/addresses/${id}`);
  },
  getWishlist: async () => {
    const { data } = await api.get("/users/wishlist");
    return data.data.wishlist;
  },
  toggleWishlist: async (restaurantId) => {
    const { data } = await api.post(`/users/wishlist/${restaurantId}`);
    return data.data;
  },
};
