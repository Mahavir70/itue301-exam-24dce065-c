import Hub from "../models/Hub.js";
import { cache, hubsKey, hubsVersion, invalidateHubs } from "../config/cache.js";
import { fail } from "../middleware/errorHandler.js";

export async function listHubs(req, res) {
  const cached = cache.get(hubsKey);
  if (cached !== undefined) return res.set("X-Cache", "HIT").json({ success: true, data: cached });
  const version = hubsVersion;
  const hubs = await Hub.find().sort({ city: 1 }).lean();
  if (version === hubsVersion) cache.set(hubsKey, hubs);
  res.set("X-Cache", "MISS").json({ success: true, data: hubs });
}

export async function updateHub(req, res) {
  const { isOperational } = req.body || {};
  if (isOperational !== undefined && typeof isOperational !== "boolean") fail(400, "isOperational must be a boolean.");
  // An empty PATCH toggles atomically. A boolean explicitly sets the desired state.
  const update = isOperational === undefined ? [{ $set: { isOperational: { $not: ["$isOperational"] } } }] : { $set: { isOperational } };
  const hub = await Hub.findByIdAndUpdate(req.params.id, update, { new: true });
  if (!hub) fail(404, "Hub not found.");
  invalidateHubs();
  res.json({ success: true, data: hub });
}
