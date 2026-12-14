import api from "./api.js";

export const foodService = {
  getFoods: async (params = {}) => {
    const { data } = await api.get("/foods", { params });
    return data.data;
  },
  getFoodById: async (id) => {
    const { data } = await api.get(`/foods/${id}`);
    return data.data.food;
  },
  getMyFoods: async () => {
    const { data } = await api.get("/foods/owner/me");
    return data.data.foods;
  },
  createFood: async (payload) => {
    const { data } = await api.post("/foods", payload);
    return data.data.food;
  },
  updateFood: async (id, payload) => {
    const { data } = await api.put(`/foods/${id}`, payload);
    return data.data.food;
  },
  toggleAvailability: async (id) => {
    const { data } = await api.patch(`/foods/${id}/availability`);
    return data.data.food;
  },
  uploadFoodImage: async (id, file) => {
    const formData = new FormData();
    formData.append("image", file);
    const { data } = await api.post(`/foods/${id}/image`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return data.data.food;
  },
  deleteFood: async (id) => {
    await api.delete(`/foods/${id}`);
  },
  getCategories: async (restaurantId) => {
    const { data } = await api.get("/categories", {
      params: restaurantId ? { restaurant: restaurantId } : {},
    });
    return data.data.categories;
  },
  getMyCategories: async () => {
    const { data } = await api.get("/categories/owner/me");
    return data.data.categories;
  },
  createCategory: async (payload) => {
    const { data } = await api.post("/categories", payload);
    return data.data.category;
  },
  updateCategory: async (id, payload) => {
    const { data } = await api.patch(`/categories/${id}`, payload);
    return data.data.category;
  },
  deleteCategory: async (id) => {
    await api.delete(`/categories/${id}`);
  },
};
