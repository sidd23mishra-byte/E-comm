import express from "express";
import {
  createPayment,
  updatePaymentStatus,
  getPaymentById,
  getUserPayments,
  refundPayment
} from "../controllers/payment.controller.js";
import { validateAuth, authorizeRoles } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Create a new payment (user)
router.post("/", validateAuth, authorizeRoles("user"), createPayment);

// Update payment status (admin or user)
router.patch("/:id", validateAuth, authorizeRoles("user", "admin"), updatePaymentStatus);

// Get payment by ID (user or admin)
router.get("/:id", validateAuth, authorizeRoles("user", "admin"), getPaymentById);

// Get all payments of logged-in user
router.get("/", validateAuth, authorizeRoles("user"), getUserPayments);

// Refund payment (admin only)
router.patch("/:id/refund", validateAuth, authorizeRoles("admin"), refundPayment);

export default router;
