import mongoose from "mongoose";

const deliverySchema = new mongoose.Schema(
  {
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true,
    },
    restaurant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Restaurant",
      required: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    deliveryPartner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    status: {
      type: String,
      enum: ["AVAILABLE", "ASSIGNED", "PICKED_UP", "OUT_FOR_DELIVERY", "DELIVERED"],
      default: "AVAILABLE",
    },
    pickupAddress: {
      name: String,
      phone: String,
      street: String,
      city: String,
      state: String,
      postalCode: String,
    },
    dropoffAddress: {
      fullName: String,
      phone: String,
      street: String,
      apartment: String,
      city: String,
      state: String,
      postalCode: String,
      landmark: String,
    },
    deliveryFee: {
      type: Number,
      default: 0,
    },
    partnerEarning: {
      type: Number,
      default: 0,
    },
    rejectedBy: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
    assignedAt: Date,
    pickedUpAt: Date,
    outForDeliveryAt: Date,
    deliveredAt: Date,
  },
  { timestamps: true }
);

deliverySchema.index({ status: 1, createdAt: -1 });
deliverySchema.index({ deliveryPartner: 1, status: 1 });

const Delivery = mongoose.model("Delivery", deliverySchema);

export default Delivery;
