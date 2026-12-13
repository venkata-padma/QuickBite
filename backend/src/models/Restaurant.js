import mongoose from "mongoose";

const restaurantSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    name: {
      type: String,
      required: [true, "Restaurant name is required"],
      trim: true,
      maxlength: 120,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 600,
    },
    cuisineTypes: {
      type: [String],
      default: [],
    },
    logo: {
      type: String,
      default: "",
    },
    banner: {
      type: String,
      default: "",
    },
    phone: {
      type: String,
      trim: true,
      default: "",
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: "",
    },
    address: {
      street: { type: String, required: [true, "Street is required"], trim: true },
      city: { type: String, required: [true, "City is required"], trim: true },
      state: { type: String, required: [true, "State is required"], trim: true },
      postalCode: { type: String, required: [true, "Postal code is required"], trim: true },
    },
    deliveryFee: {
      type: Number,
      default: 35,
      min: 0,
    },
    minOrderAmount: {
      type: Number,
      default: 99,
      min: 0,
    },
    estimatedDeliveryTime: {
      type: String,
      default: "30-40 mins",
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    numReviews: {
      type: Number,
      default: 0,
    },
    totalOrders: {
      type: Number,
      default: 0,
    },
    isOpen: {
      type: Boolean,
      default: true,
    },
    isApproved: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    commissionRate: {
      type: Number,
      default: 15,
      min: 0,
      max: 50,
    },
  },
  { timestamps: true }
);

restaurantSchema.index({ name: "text", description: "text", cuisineTypes: "text" });
restaurantSchema.index({ isApproved: 1, isActive: 1, rating: -1 });
restaurantSchema.index({ "address.city": 1 });

const Restaurant = mongoose.model("Restaurant", restaurantSchema);

export default Restaurant;
