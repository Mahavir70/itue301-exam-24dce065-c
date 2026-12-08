import { randomBytes } from "node:crypto";
import Parcel, { FLOW } from "../models/Parcel.js";
import Customer from "../models/Customer.js";
import Hub from "../models/Hub.js";
import parcelEvents from "../events/parcelEvents.js";
import { fail } from "../middleware/errorHandler.js";

export async function bookParcel(req, res) {
  const { originHubId, destinationCity, weightKg, serviceType } = req.body;
  const hub = await Hub.findById(originHubId);
  if (!hub || !hub.isOperational) fail(400, "Select an operational origin hub.");
  const customer = await Customer.findById(req.user.id).select("email");
  if (!customer) fail(401, "Account no longer exists.");
  const baseCharge = 50 + 20 * weightKg;
  const parcel = await Parcel.create({
    trackingId: "SP" + randomBytes(8).toString("hex").toUpperCase(), customerId: customer._id,
    originHubId, destinationCity, weightKg, serviceType,
    charge: Math.round(serviceType === "express" ? baseCharge * 1.5 : baseCharge)
  });
  parcelEvents.emit("parcel-booked", { trackingId: parcel.trackingId, destinationCity: parcel.destinationCity, email: customer.email });
  res.status(201).json({ success: true, data: parcel });
}

export async function myParcels(req, res) {
  const parcels = await Parcel.find({ customerId: req.user.id }).sort({ createdAt: -1 }).populate("originHubId", "name city");
  res.json({ success: true, data: parcels });
}

export async function cancelParcel(req, res) {
  const parcel = await Parcel.findById(req.params.id);
  if (!parcel) fail(404, "Parcel not found.");
  if (parcel.customerId.toString() !== req.user.id) fail(403, "Only the parcel owner can cancel it.");
  const updated = await Parcel.findOneAndUpdate(
    { _id: parcel._id, customerId: req.user.id, status: "booked" },
    { $set: { status: "cancelled" } }, { new: true }
  );
  if (!updated) fail(400, "Only booked parcels can be cancelled.");
  res.json({ success: true, data: updated });
}

export async function updateStatus(req, res) {
  const { status } = req.body || {};
  const index = FLOW.indexOf(status);
  if (index < 1) fail(400, "Choose the immediate next delivery status.");
  const identifier = req.params.id;
  const filter = /^SP[0-9A-F]{16}$/i.test(identifier) ? { trackingId: identifier.toUpperCase() } : { _id: identifier };
  const updated = await Parcel.findOneAndUpdate(
    { ...filter, status: FLOW[index - 1] }, { $set: { status } }, { new: true }
  );
  if (!updated) {
    if (!await Parcel.exists(filter)) fail(404, "Parcel not found.");
    fail(400, "Only the immediate next delivery status is allowed.");
  }
  res.json({ success: true, data: updated });
}
