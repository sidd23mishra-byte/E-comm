import express from "express";
import {
  createOrder,
  getOrderById,
  getUserOrders,
  getSellerOrders,
  updateOrderStatus,
  cancelOrder,
  searchOrders,
  updateDeliveryDetails,
  confirmOrder
} from "../controllers/order.controller.js";

import { validateAuth, authorizeRoles, AdminVerify } from "../middlewares/auth.middleware.js";

const router = express.Router();

// ---------------------
// ORDERS ROUTES
// ---------------------

// Create new order (User)
router.post("/", validateAuth, authorizeRoles("user"), createOrder);

// Get all orders of logged-in user
router.get("/user/orders", validateAuth, authorizeRoles("user"), getUserOrders);

// Get all orders of logged-in seller
router.get("/seller/orders", validateAuth, authorizeRoles("seller"), getSellerOrders);

// Search orders (Admin)
router.get("/search", validateAuth, AdminVerify, searchOrders);

// Get order by ID (User/Seller/Admin)
router.get("/:id", validateAuth, getOrderById);

// Confirm order (Seller/Admin)
router.patch("/:id/confirm", validateAuth, authorizeRoles("seller", "admin"), confirmOrder);

// Update delivery info (Seller/Admin)
router.patch("/:id/delivery", validateAuth, authorizeRoles("seller", "admin"), updateDeliveryDetails);

// Update order status (Seller/Admin)
router.patch("/:id/status", validateAuth, authorizeRoles("seller", "admin"), updateOrderStatus);

// Cancel order (User)
router.patch("/:id/cancel", validateAuth, authorizeRoles("user"), cancelOrder);

export default router;
