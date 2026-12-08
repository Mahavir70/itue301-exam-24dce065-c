import mongoose from "mongoose";
import { mongoUri } from "./env.js";

export function connectDB() {
  return mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
}
