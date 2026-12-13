import { useCallback, useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { CheckCircle2, Clock, DollarSign, ShoppingBag, Star, Upload } from "lucide-react";
import { restaurantService } from "../../services/restaurantService.js";
import { restaurantProfileSchema } from "../../utils/validation.js";
import { formatCurrency } from "../../utils/formatCurrency.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import Input from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";
import Loader from "../../components/common/Loader.jsx";

export default function RestaurantDashboard() {
  const { showToast } = useNotifications();
  const [restaurant, setRestaurant] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(restaurantProfileSchema),
    defaultValues: {
      deliveryFee: 35,
      minOrderAmount: 99,
      estimatedDeliveryTime: "30-40 mins",
      isOpen: true,
    },
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const rest = await restaurantService.getMyRestaurant();
      setRestaurant(rest);
      if (rest) {
        reset({
          name: rest.name,
          description: rest.description || "",
          cuisineTypes: (rest.cuisineTypes || []).join(", "),
          phone: rest.phone || "",
          email: rest.email || "",
          street: rest.address?.street || "",
          city: rest.address?.city || "",
          state: rest.address?.state || "",
          postalCode: rest.address?.postalCode || "",
          deliveryFee: rest.deliveryFee ?? 35,
          minOrderAmount: rest.minOrderAmount ?? 99,
          estimatedDeliveryTime: rest.estimatedDeliveryTime || "30-40 mins",
          isOpen: rest.isOpen ?? true,
        });
        const stats = await restaurantService.getOwnerAnalytics();
        setAnalytics(stats);
      }
    } catch {
      showToast("Failed to load restaurant profile", "error");
    } finally {
      setLoading(false);
    }
  }, [reset, showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const onSubmit = async (values) => {
    const payload = {
      name: values.name,
      description: values.description,
      cuisineTypes: values.cuisineTypes,
      phone: values.phone,
      email: values.email,
      address: {
        street: values.street,
        city: values.city,
        state: values.state,
        postalCode: values.postalCode,
      },
      deliveryFee: values.deliveryFee,
      minOrderAmount: values.minOrderAmount,
      estimatedDeliveryTime: values.estimatedDeliveryTime,
      isOpen: values.isOpen,
    };

    try {
      if (restaurant) {
        const updated = await restaurantService.updateMyRestaurant(payload);
        setRestaurant(updated);
        showToast("Restaurant profile updated", "success");
      } else {
        const created = await restaurantService.createRestaurant(payload);
        setRestaurant(created);
        showToast("Restaurant submitted for admin approval", "success");
      }
      await loadData();
    } catch (err) {
      showToast(err.response?.data?.message || "Save failed", "error");
    }
  };

  const handleUpload = async (type, file) => {
    if (!file) return;
    setUploading(true);
    try {
      const updated =
        type === "logo"
          ? await restaurantService.uploadLogo(file)
          : await restaurantService.uploadBanner(file);
      setRestaurant(updated);
      showToast(`Restaurant ${type} uploaded`, "success");
    } catch (err) {
      showToast(err.response?.data?.message || `Failed to upload ${type}`, "error");
    } finally {
      setUploading(false);
    }
  };

  if (loading) return <Loader label="Loading kitchen dashboard..." />;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-charcoal">
            {restaurant ? restaurant.name : "Setup Your Restaurant"}
          </h1>
          <p className="text-sm text-muted mt-1">
            Manage your storefront details, hours, and kitchen performance
          </p>
        </div>

        {restaurant && (
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
              restaurant.isApproved
                ? "bg-success/10 text-success border-success/30"
                : "bg-secondary/15 text-secondary border-secondary/30"
            }`}
          >
            {restaurant.isApproved ? (
              <>
                <CheckCircle2 className="w-4 h-4" /> Approved & Live
              </>
            ) : (
              <>
                <Clock className="w-4 h-4" /> Pending Admin Approval
              </>
            )}
          </span>
        )}
      </div>

      {analytics?.summary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              label: "Total Orders",
              value: analytics.summary.totalOrders,
              icon: ShoppingBag,
              color: "text-primary",
            },
            {
              label: "Pending Action",
              value: analytics.summary.pendingOrders,
              icon: Clock,
              color: "text-secondary",
            },
            {
              label: "Net Earnings",
              value: formatCurrency(analytics.summary.totalRevenue),
              icon: DollarSign,
              color: "text-success",
            },
            {
              label: "Average Rating",
              value: Number(analytics.summary.rating || 0).toFixed(1),
              icon: Star,
              color: "text-secondary",
            },
          ].map((stat) => {
            const Icon = stat.icon;
            return (
              <div
                key={stat.label}
                className="bg-white border border-border rounded-2xl p-5 shadow-sm flex items-center justify-between"
              >
                <div>
                  <p className="text-xs font-medium text-muted">{stat.label}</p>
                  <p className="font-heading text-2xl font-bold text-charcoal mt-1">
                    {stat.value}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-xl bg-cream flex items-center justify-center">
                  <Icon className={`w-5 h-5 ${stat.color}`} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {restaurant && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-border rounded-2xl p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {restaurant.logo ? (
                <img
                  src={restaurant.logo}
                  alt="Logo"
                  className="w-14 h-14 rounded-xl object-cover border border-border"
                />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-cream border border-border flex items-center justify-center text-xs text-muted">
                  No Logo
                </div>
              )}
              <div>
                <p className="text-sm font-semibold text-charcoal">Restaurant Logo</p>
                <p className="text-xs text-muted">Square PNG or JPG up to 5MB</p>
              </div>
            </div>
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-cream text-xs font-semibold cursor-pointer hover:bg-cream/70">
              <Upload className="w-3.5 h-3.5" />
              {uploading ? "Uploading..." : "Upload"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUpload("logo", e.target.files?.[0])}
              />
            </label>
          </div>

          <div className="bg-white border border-border rounded-2xl p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {restaurant.banner ? (
                <img
                  src={restaurant.banner}
                  alt="Banner"
                  className="w-20 h-14 rounded-xl object-cover border border-border"
                />
              ) : (
                <div className="w-20 h-14 rounded-xl bg-cream border border-border flex items-center justify-center text-xs text-muted">
                  No Banner
                </div>
              )}
              <div>
                <p className="text-sm font-semibold text-charcoal">Cover Banner</p>
                <p className="text-xs text-muted">Wide image for restaurant header</p>
              </div>
            </div>
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border bg-cream text-xs font-semibold cursor-pointer hover:bg-cream/70">
              <Upload className="w-3.5 h-3.5" />
              {uploading ? "Uploading..." : "Upload"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleUpload("banner", e.target.files?.[0])}
              />
            </label>
          </div>
        </div>
      )}

      <div className="bg-white border border-border rounded-2xl p-6 shadow-sm">
        <h2 className="font-heading text-lg font-bold text-charcoal mb-4">
          Restaurant Profile Details
        </h2>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Restaurant Name" error={errors.name?.message} {...register("name")} />
            <Input
              label="Cuisines (comma separated)"
              placeholder="Indian, Biryani, Kebabs"
              error={errors.cuisineTypes?.message}
              {...register("cuisineTypes")}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-charcoal mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              {...register("description")}
              className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary/25"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input label="Contact Phone" {...register("phone")} />
            <Input label="Contact Email" type="email" error={errors.email?.message} {...register("email")} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Input label="Street" error={errors.street?.message} {...register("street")} />
            <Input label="City" error={errors.city?.message} {...register("city")} />
            <Input label="State" error={errors.state?.message} {...register("state")} />
            <Input label="Postal Code" error={errors.postalCode?.message} {...register("postalCode")} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Input label="Delivery Fee (₹)" type="number" {...register("deliveryFee")} />
            <Input label="Min Order Amount (₹)" type="number" {...register("minOrderAmount")} />
            <Input label="Est. Delivery Time" placeholder="30-40 mins" {...register("estimatedDeliveryTime")} />
          </div>

          <label className="inline-flex items-center gap-2 text-sm font-medium text-charcoal">
            <input type="checkbox" className="accent-success" {...register("isOpen")} />
            Restaurant is currently Open for orders
          </label>

          <div className="pt-2">
            <Button type="submit" loading={isSubmitting}>
              {restaurant ? "Save Restaurant Profile" : "Register Restaurant"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
