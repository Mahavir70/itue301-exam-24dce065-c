import dotenv from "dotenv";
import { fileURLToPath } from "node:url";

dotenv.config({ path: fileURLToPath(new URL("../.env", import.meta.url)), quiet: true });
export const port = Number(process.env.PORT || 3000);
export const mongoUri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/swiftparcelDB";
export const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret === "replace_with_secure_secret" || jwtSecret.length < 32) {
  throw new Error("Set JWT_SECRET to a random secret of at least 32 characters in backend/.env.");
}
