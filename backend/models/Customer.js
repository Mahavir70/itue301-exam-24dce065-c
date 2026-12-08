import mongoose from "mongoose";

const schema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  password: { type: String, required: true, select: false },
  phone: String,
  role: { type: String, enum: ["customer", "agent", "admin"], default: "customer" }
}, { timestamps: true, collection: "Customer" });

export default mongoose.model("Customer", schema);
