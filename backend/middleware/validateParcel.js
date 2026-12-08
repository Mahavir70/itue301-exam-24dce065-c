import mongoose from "mongoose";

export default function validateParcel(req, res, next) {
  const { destinationCity, weightKg, serviceType, originHubId } = req.body || {};
  const errors = {};
  if (typeof destinationCity !== "string" || !destinationCity.trim()) errors.destinationCity = "Enter a destination city.";
  if (!Number.isFinite(weightKg) || weightKg < 0.1 || weightKg > 30) errors.weightKg = "Enter a weight between 0.1 and 30 kg.";
  if (!["standard", "express"].includes(serviceType)) errors.serviceType = "Select standard or express.";
  if (!mongoose.isObjectIdOrHexString(originHubId)) errors.originHubId = "Select a valid origin hub.";
  if (Object.keys(errors).length) return res.status(400).json({ success: false, message: Object.values(errors).join(" "), errors });
  next();
}
