import { Router } from "express";
import authGuard from "../middleware/authGuard.js";
import authorize from "../middleware/authorize.js";
import validateParcel from "../middleware/validateParcel.js";
import { bookParcel, myParcels, cancelParcel, updateStatus } from "../controllers/parcelController.js";

const router = Router();
router.use(authGuard);
router.post("/", authorize("customer"), validateParcel, bookParcel);
router.get("/my", authorize("customer"), myParcels);
router.patch("/:id/cancel", authorize("customer"), cancelParcel);
router.patch("/:id/status", authorize("agent"), updateStatus);
export default router;
