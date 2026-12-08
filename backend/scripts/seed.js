import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { connectDB } from "../config/db.js";
import Customer from "../models/Customer.js";
import Hub from "../models/Hub.js";

const hubs = [
  { name: "Ahmedabad Central Hub", city: "Ahmedabad", pincode: "380001", isOperational: true },
  { name: "Vadodara Distribution Hub", city: "Vadodara", pincode: "390001", isOperational: true },
  { name: "Surat Courier Hub", city: "Surat", pincode: "395003", isOperational: false }
];
try {
  await connectDB();
  await Customer.init();
  for (const role of ["agent", "customer"]) {
    const email = role + "@swiftparcel.test";
    const password = process.env["SEED_" + role.toUpperCase() + "_PASSWORD"];
    if (!password || password.length < 8) throw new Error("Set both seed passwords in backend/.env (8+ characters).");
    await Customer.updateOne({ email }, { $setOnInsert: { name: role === "agent" ? "Demo Agent" : "Demo Customer", email, role, password: await bcrypt.hash(password, 10) } }, { upsert: true, runValidators: true });
  }
  for (const hub of hubs) await Hub.updateOne({ name: hub.name }, { $setOnInsert: hub }, { upsert: true, runValidators: true });
  console.log("Demo accounts and three regional hubs are ready.");
} catch (error) {
  console.error("Seed failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
