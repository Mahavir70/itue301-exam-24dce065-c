import { Router } from "express";
import authGuard from "../middleware/authGuard.js";
import authorize from "../middleware/authorize.js";
import { listHubs, updateHub } from "../controllers/hubController.js";

const router = Router();
router.get("/", listHubs);
router.patch("/:id", authGuard, authorize("agent"), updateHub);
export default router;
