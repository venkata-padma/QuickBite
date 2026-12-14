import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Edit2, Plus, Trash2, Upload } from "lucide-react";
import { foodService } from "../../services/foodService.js";
import { foodItemSchema } from "../../utils/validation.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import { FALLBACK_FOOD_IMAGE } from "../../utils/constants.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import Input from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";
import Modal from "../../components/common/Modal.jsx";

export default function FoodManagement() {
  const { showToast } = useNotifications();
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(foodItemSchema),
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [foodList, catList] = await Promise.all([
        foodService.getMyFoods(),
        foodService.getMyCategories(),
      ]);
      setFoods(foodList);
      setCategories(catList);
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to load food items", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openModal = (food = null) => {
    setEditing(food);
    reset({
      name: food?.name || "",
      category: food?.category?._id || categories[0]?._id || "",
      description: food?.description || "",
      price: food?.price || "",
      discountPrice: food?.discountPrice ?? "",
      image: food?.image || "",
      videoUrl: food?.videoUrl || "",
      preparationTime: food?.preparationTime || 20,
      isVeg: food?.isVeg ?? false,
      isAvailable: food?.isAvailable ?? true,
      isPopular: food?.isPopular ?? false,
    });
    setModalOpen(true);
  };

  const onSubmit = async (values) => {
    try {
      if (editing) {
        await foodService.updateFood(editing._id, values);
        showToast("Food item updated", "success");
      } else {
        await foodService.createFood(values);
        showToast("Food item added", "success");
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err.response?.data?.message || "Failed to save food item", "error");
    }
  };

  const handleToggleAvailability = async (id) => {
    try {
      const updated = await foodService.toggleAvailability(id);
      setFoods((prev) => prev.map((f) => (f._id === id ? { ...f, isAvailable: updated.isAvailable } : f)));
      showToast(
        updated.isAvailable ? "Item marked available" : "Item marked unavailable",
        "info"
      );
    } catch {
      showToast("Failed to toggle availability", "error");
    }
  };

  const handleImageUpload = async (id, file) => {
    if (!file) return;
    try {
      const updated = await foodService.uploadFoodImage(id, file);
      setFoods((prev) => prev.map((f) => (f._id === id ? { ...f, image: updated.image } : f)));
      showToast("Dish image uploaded", "success");
    } catch (err) {
      showToast(err.response?.data?.message || "Upload failed", "error");
    }
  };

  const handleDelete = async (id) => {
    try {
      await foodService.deleteFood(id);
      setFoods((prev) => prev.filter((f) => f._id !== id));
      showToast("Food item deleted", "info");
    } catch {
      showToast("Failed to delete food item", "error");
    }
  };

  if (loading) return <Loader label="Loading food menu..." />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-charcoal">Food Items</h1>
          <p className="text-sm text-muted">Manage dishes, pricing, images, and stock status</p>
        </div>
        <Button onClick={() => openModal()} disabled={categories.length === 0}>
          <Plus className="w-4 h-4" /> Add Dish
        </Button>
      </div>

      {categories.length === 0 && (
        <div className="p-4 rounded-xl bg-secondary/10 border border-secondary/30 text-sm text-charcoal">
          Create at least one menu category in <strong>Menu & Categories</strong> before adding food items.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {foods.map((food) => (
          <div key={food._id} className="bg-white border border-border rounded-2xl overflow-hidden shadow-sm">
            <div className="relative h-40 bg-cream">
              <img
                src={food.image || FALLBACK_FOOD_IMAGE}
                alt={food.name}
                className="w-full h-full object-cover"
              />
              <label className="absolute bottom-2 right-2 px-2.5 py-1 rounded-lg bg-white/95 border border-border text-xs font-semibold cursor-pointer inline-flex items-center gap-1">
                <Upload className="w-3.5 h-3.5" /> Photo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(food._id, e.target.files?.[0])}
                />
              </label>
            </div>

            <div className="p-4 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-heading text-base font-bold text-charcoal">{food.name}</h3>
                  <p className="text-xs text-muted">{food.category?.name}</p>
                </div>
                <span className="font-heading text-sm font-bold text-primary">
                  {formatCurrency(food.discountPrice ?? food.price)}
                </span>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => handleToggleAvailability(food._id)}
                  className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
                    food.isAvailable
                      ? "bg-success/10 text-success border-success/30"
                      : "bg-stone-100 text-muted border-border"
                  }`}
                >
                  {food.isAvailable ? "Available" : "Out of Stock"}
                </button>

                <div className="space-x-1">
                  <button
                    type="button"
                    onClick={() => openModal(food)}
                    className="p-1.5 rounded-lg text-muted hover:text-primary hover:bg-cream"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(food._id)}
                    className="p-1.5 rounded-lg text-muted hover:text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? "Edit Food Item" : "Add Food Item"}
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
          <Input label="Dish Name" error={errors.name?.message} {...register("name")} />

          <div>
            <label className="block text-sm font-medium text-charcoal mb-1.5">Category</label>
            <select
              {...register("category")}
              className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm"
            >
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
            {errors.category && (
              <p className="mt-1 text-xs text-red-600">{errors.category.message}</p>
            )}
          </div>

          <Input label="Description" {...register("description")} />

          <div className="grid grid-cols-3 gap-3">
            <Input label="Price (₹)" type="number" error={errors.price?.message} {...register("price")} />
            <Input label="Offer Price" type="number" {...register("discountPrice")} />
            <Input label="Prep (mins)" type="number" {...register("preparationTime")} />
          </div>

          <Input label="Image URL (optional)" placeholder="https://..." {...register("image")} />
          <Input
            label="Prep Video Clip URL (optional)"
            placeholder="/videos/pizza-serve.mp4 or https://..."
            {...register("videoUrl")}
          />

          <div className="flex flex-wrap gap-4 pt-1 text-sm">
            <label className="flex items-center gap-2">
              <input type="checkbox" className="accent-success" {...register("isVeg")} />
              Veg
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="accent-primary" {...register("isAvailable")} />
              Available
            </label>
            <label className="flex items-center gap-2">
              <input type="checkbox" className="accent-secondary" {...register("isPopular")} />
              Mark Popular
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              Save Dish
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
