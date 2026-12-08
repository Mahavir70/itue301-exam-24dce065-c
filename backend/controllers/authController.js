import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import Customer from "../models/Customer.js";
import { fail } from "../middleware/errorHandler.js";
import { jwtSecret } from "../config/env.js";

function profile({ _id, name, email, phone, role }) {
  return { _id, name, email, phone, role };
}

export async function register(req, res) {
  const { name, email, password, phone } = req.body || {};
  if (typeof name !== "string" || !name.trim() || typeof email !== "string" || !email.trim()) fail(400, "Enter your name and email.");
  if (typeof password !== "string" || password.length < 8 || Buffer.byteLength(password) > 72) fail(400, "Use a password of at least 8 characters and at most 72 bytes.");
  if (phone !== undefined && typeof phone !== "string") fail(400, "Enter a valid phone number.");
  const customer = await Customer.create({ name, email: email.trim().toLowerCase(), phone, password: await bcrypt.hash(password, 10), role: "customer" });
  res.status(201).json({ success: true, data: profile(customer) });
}

export async function login(req, res) {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") fail(401, "Invalid email or password.");
  const customer = await Customer.findOne({ email: email.trim().toLowerCase() }).select("+password");
  if (!customer || !await bcrypt.compare(password, customer.password)) fail(401, "Invalid email or password.");
  const token = jwt.sign({ id: customer.id, role: customer.role }, jwtSecret, { expiresIn: "1h", algorithm: "HS256" });
  res.json({ success: true, data: { token, customer: profile(customer) } });
}
