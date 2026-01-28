import express from "express";
import {
    createProduct,
    updateProduct,
    deleteProduct,
    getProductById,
    getProducts,
    searchProducts,
    getFeaturedProducts,
    getNewArrivals
} from "../controllers/product.controller.js";

import { validateAuth } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

const router = express.Router();

/* ---------------- SELLER / PROTECTED ROUTES ---------------- */

// Create product
router.post(
    "/",
    validateAuth,
    upload.array("images", 5),
    createProduct
);

// Update product
router.put(
    "/:id",
    validateAuth,
    upload.array("images", 5),
    updateProduct
);

// Delete product
router.delete(
    "/:id",
    validateAuth,
    deleteProduct
);

/* ---------------- PUBLIC ROUTES ---------------- */

// Get all products (pagination + filters)
router.get("/", getProducts);

// Search products
router.get("/search", searchProducts);

// Featured products
router.get("/featured", getFeaturedProducts);

// New arrivals
router.get("/new-arrivals", getNewArrivals);

// Get product by ID (keep LAST)
router.get("/:id", getProductById);

export default router;
