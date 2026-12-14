import { z } from "zod";

export const restaurantSchema = z.object({
  name: z.string().trim().min(2, "Restaurant name is required").max(120),
  description: z.string().trim().max(600).optional().default(""),
  cuisineTypes: z
    .union([z.array(z.string().trim().min(1)), z.string()])
    .optional()
    .transform((val) => {
      if (!val) return [];
      if (Array.isArray(val)) return val;
      return val
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }),
  phone: z.string().trim().max(20).optional().default(""),
  email: z.string().trim().email().optional().or(z.literal("")),
  address: z.object({
    street: z.string().trim().min(3, "Street is required"),
    city: z.string().trim().min(2, "City is required"),
    state: z.string().trim().min(2, "State is required"),
    postalCode: z.string().trim().min(3, "Postal code is required"),
  }),
  deliveryFee: z.coerce.number().min(0).max(500).optional().default(35),
  minOrderAmount: z.coerce.number().min(0).max(5000).optional().default(99),
  estimatedDeliveryTime: z.string().trim().max(40).optional().default("30-40 mins"),
  isOpen: z.boolean().optional().default(true),
  logo: z.string().trim().optional(),
  banner: z.string().trim().optional(),
});

export const updateRestaurantSchema = restaurantSchema.partial();

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required").max(60),
  description: z.string().trim().max(250).optional().default(""),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().min(0).optional().default(0),
});

export const foodSchema = z.object({
  category: z.string().min(1, "Category is required"),
  name: z.string().trim().min(2, "Food name is required").max(120),
  description: z.string().trim().max(500).optional().default(""),
  price: z.coerce.number().min(1, "Price must be at least 1").max(100000),
  discountPrice: z.coerce.number().min(0).max(100000).nullable().optional(),
  image: z.string().trim().optional().default(""),
  videoUrl: z.string().trim().max(500).optional().default(""),
  isVeg: z.boolean().optional().default(false),
  isAvailable: z.boolean().optional().default(true),
  isPopular: z.boolean().optional().default(false),
  preparationTime: z.coerce.number().int().min(1).max(180).optional().default(20),
  tags: z.array(z.string().trim()).optional().default([]),
});

export const updateFoodSchema = foodSchema.partial();
