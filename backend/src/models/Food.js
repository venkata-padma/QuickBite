import mongoose from "mongoose";

const foodSchema = new mongoose.Schema(
  {
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, "Food item name is required"],
      trim: true,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      default: "",
      maxlength: 500,
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [1, "Price must be at least 1"],
    },
    discountPrice: {
      type: Number,
      min: 0,
      default: null,
    },
    image: {
      type: String,
      default: "",
    },
    videoUrl: {
      type: String,
      trim: true,
      default: "",
    },
    isVeg: {
      type: Boolean,
      default: false,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    isPopular: {
      type: Boolean,
      default: false,
    },
    preparationTime: {
      type: Number,
      default: 20,
      min: 1,
    },
    tags: {
      type: [String],
      default: [],
    },
    rating: {
      type: Number,
      default: 4.5,
      min: 0,
      max: 5,
    },
    totalOrdered: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

foodSchema.index({ name: "text", description: "text", tags: "text" });
foodSchema.index({ restaurant: 1, category: 1, isAvailable: 1 });
foodSchema.index({ price: 1, rating: -1 });

const Food = mongoose.model("Food", foodSchema);

export default Food;
