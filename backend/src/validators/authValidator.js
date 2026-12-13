import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters").max(100),
  phone: z.string().trim().max(20).optional().default(""),
  // Public registration strictly disallows 'admin'
  role: z
    .enum(["customer", "restaurant_owner", "delivery_partner"], {
      errorMap: () => ({
        message: "Role must be customer, restaurant_owner, or delivery_partner",
      }),
    })
    .optional()
    .default("customer"),
  vehicleType: z.string().trim().max(40).optional(),
  vehicleNumber: z.string().trim().max(30).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email("Valid email is required").toLowerCase(),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1, "Reset token is required"),
  password: z.string().min(6, "New password must be at least 6 characters").max(100),
});

export const updateProfileSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().max(20).optional(),
  vehicleType: z.string().trim().max(40).optional(),
  vehicleNumber: z.string().trim().max(30).optional(),
  isAvailable: z.boolean().optional(),
});

export const addressSchema = z.object({
  label: z.string().trim().min(1).max(30).optional().default("Home"),
  fullName: z.string().trim().min(2, "Full name is required").max(80),
  phone: z.string().trim().min(7, "Phone number is required").max(20),
  street: z.string().trim().min(3, "Street address is required").max(200),
  apartment: z.string().trim().max(100).optional().default(""),
  city: z.string().trim().min(2, "City is required").max(80),
  state: z.string().trim().min(2, "State is required").max(80),
  postalCode: z.string().trim().min(3, "Postal code is required").max(20),
  landmark: z.string().trim().max(120).optional().default(""),
  isDefault: z.boolean().optional().default(false),
});
