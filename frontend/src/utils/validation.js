import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  phone: z.string().trim().optional(),
  role: z.enum(["customer", "restaurant_owner", "delivery_partner"]),
  vehicleType: z.string().trim().optional(),
  vehicleNumber: z.string().trim().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

export const addressSchema = z.object({
  label: z.string().trim().min(1, "Label is required"),
  fullName: z.string().trim().min(2, "Full name is required"),
  phone: z.string().trim().min(7, "Valid phone number is required"),
  street: z.string().trim().min(3, "Street address is required"),
  apartment: z.string().trim().optional(),
  city: z.string().trim().min(2, "City is required"),
  state: z.string().trim().min(2, "State is required"),
  postalCode: z.string().trim().min(3, "Postal code is required"),
  landmark: z.string().trim().optional(),
  isDefault: z.boolean().optional(),
});

export const restaurantProfileSchema = z.object({
  name: z.string().trim().min(2, "Restaurant name is required"),
  description: z.string().trim().optional(),
  cuisineTypes: z.string().trim().min(2, "Enter at least one cuisine"),
  phone: z.string().trim().optional(),
  email: z.string().email("Enter a valid email").optional().or(z.literal("")),
  street: z.string().trim().min(3, "Street is required"),
  city: z.string().trim().min(2, "City is required"),
  state: z.string().trim().min(2, "State is required"),
  postalCode: z.string().trim().min(3, "Postal code is required"),
  deliveryFee: z.coerce.number().min(0),
  minOrderAmount: z.coerce.number().min(0),
  estimatedDeliveryTime: z.string().trim().min(2),
  isOpen: z.boolean().optional(),
});

export const foodItemSchema = z.object({
  name: z.string().trim().min(2, "Item name is required"),
  category: z.string().min(1, "Please select a category"),
  description: z.string().trim().optional(),
  price: z.coerce.number().min(1, "Price must be at least 1"),
  discountPrice: z
    .union([z.coerce.number().min(0), z.literal("")])
    .optional()
    .transform((val) => (val === "" ? null : val)),
  image: z.string().trim().optional(),
  videoUrl: z.string().trim().max(500).optional().default(""),
  preparationTime: z.coerce.number().int().min(1).default(20),
  isVeg: z.boolean().default(false),
  isAvailable: z.boolean().default(true),
  isPopular: z.boolean().default(false),
});
