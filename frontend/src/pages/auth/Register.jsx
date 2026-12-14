import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { UtensilsCrossed } from "lucide-react";
import { EASE_PREMIUM } from "../../components/animations/MotionPrimitives.jsx";
import { registerSchema } from "../../utils/validation.js";
import { ROLE_DASHBOARD_PATH } from "../../utils/constants.js";
import { useAuth } from "../../hooks/useAuth.js";
import { useNotifications } from "../../context/NotificationContext.jsx";
import Input from "../../components/common/Input.jsx";
import Button from "../../components/common/Button.jsx";

export default function Register() {
  const { register: registerUser } = useAuth();
  const { showToast } = useNotifications();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState("");

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      role: "customer",
      vehicleType: "Bike",
    },
  });

  const selectedRole = watch("role");

  const onSubmit = async (values) => {
    setServerError("");
    try {
      const user = await registerUser(values);
      showToast("Account created successfully!", "success");
      navigate(ROLE_DASHBOARD_PATH[user.role] || "/", { replace: true });
    } catch (err) {
      setServerError(err.response?.data?.message || "Registration failed");
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12 bg-cream">
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: EASE_PREMIUM }}
        className="w-full max-w-lg bg-white border border-border rounded-2xl p-6 sm:p-8 shadow-sm"
      >
        <div className="flex items-center gap-2.5 mb-6">
          <div className="w-9 h-9 rounded-xl bg-primary text-white flex items-center justify-center">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-heading text-xl font-bold text-charcoal">Create your account</h1>
            <p className="text-xs text-muted">Join QuickBite as a customer or partner</p>
          </div>
        </div>

        {serverError && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label="Full Name"
              placeholder="Aarav Sharma"
              error={errors.name?.message}
              {...register("name")}
            />
            <Input
              label="Phone Number"
              placeholder="+91 98765 43210"
              error={errors.phone?.message}
              {...register("phone")}
            />
          </div>

          <Input
            label="Email Address"
            type="email"
            placeholder="you@example.com"
            error={errors.email?.message}
            {...register("email")}
          />

          <Input
            label="Password"
            type="password"
            placeholder="At least 6 characters"
            error={errors.password?.message}
            {...register("password")}
          />

          <div>
            <label className="block text-sm font-medium text-charcoal mb-1.5">
              Account Type
            </label>
            <select
              {...register("role")}
              className="w-full rounded-xl border border-border bg-white px-3.5 py-2.5 text-sm text-charcoal focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
            >
              <option value="customer">Customer — Order food</option>
              <option value="restaurant_owner">Restaurant Owner — Manage kitchen</option>
              <option value="delivery_partner">Delivery Partner — Deliver orders</option>
            </select>
            {errors.role && <p className="mt-1 text-xs text-red-600">{errors.role.message}</p>}
          </div>

          {selectedRole === "delivery_partner" && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl bg-cream border border-border">
              <Input
                label="Vehicle Type"
                placeholder="Bike / Scooter"
                {...register("vehicleType")}
              />
              <Input
                label="Vehicle Number"
                placeholder="KA-01-AB-1234"
                {...register("vehicleNumber")}
              />
            </div>
          )}

          <Button type="submit" className="w-full" loading={isSubmitting}>
            Create Account
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-muted">
          Already have an account?{" "}
          <Link to="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </p>
      </motion.div>
    </div>
  );
}
