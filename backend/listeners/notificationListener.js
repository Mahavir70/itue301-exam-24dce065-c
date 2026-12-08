import { setTimeout as delay } from "node:timers/promises";
import parcelEvents from "../events/parcelEvents.js";

export default function registerNotificationListener() {
  parcelEvents.on("parcel-booked", async ({ trackingId, destinationCity, email }) => {
    try {
      console.log(`[NOTIFY] start ${new Date().toISOString()} ${trackingId}`);
      await delay(2000);
      if (!email || !destinationCity) throw new Error("Missing notification details");
      console.log(`[NOTIFY] done  ${new Date().toISOString()} ${trackingId}`);
    } catch (error) {
      console.error("[NOTIFY] failed", trackingId, error.message);
    }
  });
}
