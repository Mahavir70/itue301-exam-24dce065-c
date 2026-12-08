import express from "express";
import cors from "cors";
import { port } from "./config/env.js";
import { connectDB } from "./config/db.js";
import Customer from "./models/Customer.js";
import Parcel from "./models/Parcel.js";
import authRoutes from "./routes/authRoutes.js";
import hubRoutes from "./routes/hubRoutes.js";
import parcelRoutes from "./routes/parcelRoutes.js";
import requestLogger from "./middleware/requestLogger.js";
import notFound from "./middleware/notFound.js";
import errorHandler from "./middleware/errorHandler.js";
import registerNotificationListener from "./listeners/notificationListener.js";

const app = express();
const origins = ["localhost", "127.0.0.1"].flatMap(host => [5173, 4173].map(port => `http://${host}:${port}`));
app.use(requestLogger);
app.use(cors({ origin: origins, exposedHeaders: ["X-Cache"] }));
app.use(express.json());
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/hubs", hubRoutes);
app.use("/api/v1/parcels", parcelRoutes);
app.use(notFound);
app.use(errorHandler);

try {
  await connectDB();
  await Promise.all([Customer.init(), Parcel.init()]);
  registerNotificationListener();
  const server = app.listen(port, () => {
    const actualPort = server.address().port;
    console.log(`MongoDB connected. SwiftParcel API listening on port ${actualPort}.`);
    process.send?.({ port: actualPort });
  });
} catch (error) {
  console.error("Server startup failed:", error.name);
  process.exitCode = 1;
}
