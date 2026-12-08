import jwt from "jsonwebtoken";
import { jwtSecret } from "../config/env.js";

export default function authGuard(req, res, next) {
  const match = /^Bearer ([^\s]+)$/i.exec(req.get("authorization") || "");
  try {
    if (!match) throw new Error();
    const { id, role } = jwt.verify(match[1], jwtSecret, { algorithms: ["HS256"] });
    req.user = { id, role };
    next();
  } catch {
    res.status(401).json({ success: false, message: "Please sign in again." });
  }
}
