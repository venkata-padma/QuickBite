import Delivery from "../models/Delivery.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import {
  acceptDeliveryAssignment,
  getAvailableDeliveries,
  getPartnerDeliveries,
  rejectDeliveryAssignment,
  updateDeliveryStatus,
} from "../services/deliveryService.js";

export const listAvailableDeliveries = asyncHandler(async (req, res) => {
  const deliveries = await getAvailableDeliveries(req.user._id);
  res
    .status(200)
    .json(new ApiResponse(200, { deliveries }, "Available deliveries fetched"));
});

export const listMyDeliveries = asyncHandler(async (req, res) => {
  const deliveries = await getPartnerDeliveries(req.user._id, req.query.status);

  const deliveredAll = await Delivery.find({
    deliveryPartner: req.user._id,
    status: "DELIVERED",
  }).select("partnerEarning deliveredAt");

  const totalEarnings = Number(
    deliveredAll.reduce((sum, d) => sum + (d.partnerEarning || 0), 0).toFixed(2)
  );

  res.status(200).json(
    new ApiResponse(
      200,
      {
        deliveries,
        stats: {
          completedDeliveries: deliveredAll.length,
          totalEarnings,
        },
      },
      "Partner deliveries fetched"
    )
  );
});

export const acceptDelivery = asyncHandler(async (req, res) => {
  const delivery = await acceptDeliveryAssignment(req.params.id, req.user);
  res.status(200).json(new ApiResponse(200, { delivery }, "Delivery accepted"));
});

export const rejectDelivery = asyncHandler(async (req, res) => {
  await rejectDeliveryAssignment(req.params.id, req.user._id);
  res.status(200).json(new ApiResponse(200, null, "Delivery request declined"));
});

export const updateDeliveryProgress = asyncHandler(async (req, res) => {
  const result = await updateDeliveryStatus({
    deliveryId: req.params.id,
    partnerId: req.user._id,
    status: req.body.status,
  });

  res
    .status(200)
    .json(new ApiResponse(200, result, "Delivery status updated"));
});
