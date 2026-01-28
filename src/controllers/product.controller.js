import mongoose from "mongoose";
import Product from "../modals/product.model.js";
import asyncHandler from "../utils/asyncHandler.util.js";
import ApiError from "../utils/apiError.util.js";
import ApiResponse from "../utils/apiResponse.util.js";
import {uploadOnCloudinary} from "../utils/cloudinary.util.js";

export const createProduct = asyncHandler(async (req, res) => {
    const seller = req.user?._id;
    if (!seller) throw new ApiError(401, "Unauthorized");

    const { name, description, category, variants } = req.body;
    if (!name || !description || !category) {
        throw new ApiError(400, "Name, description and category are required");
    }

    let images = [];
    if (req.files?.length) {
        for (const file of req.files) {
            const uploaded = await uploadOnCloudinary(file.path);
            if (!uploaded?.secure_url) {
                throw new ApiError(500, "Image upload failed");
            }
            images.push({ url: uploaded.secure_url, altText: name });
        }
    }

    const parsedVariants = variants
        ? typeof variants === "string"
            ? JSON.parse(variants)
            : variants
        : [];

    const product = await Product.create({
        ...req.body,
        variants: parsedVariants,
        images,
        seller,
    });

    res.status(201).json(
        new ApiResponse(201, product, "Product created successfully")
    );
});

export const updateProduct = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const seller = req.user?._id;

    if (!seller) throw new ApiError(401, "Unauthorized");
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new ApiError(400, "Invalid product ID");
    }

    const allowedFields = [
        "name",
        "description",
        "price",
        "discount",
        "discountType",
        "category",
        "tags",
        "variants",
        "images",
        "brand",
        "isActive",
        "isNew",
        "weight",
        "dimensions",
    ];

    const updateData = {};
    allowedFields.forEach(f => {
        if (req.body[f] !== undefined) updateData[f] = req.body[f];
    });

    const product = await Product.findOneAndUpdate(
        { _id: id, seller },
        { $set: updateData },
        { new: true, runValidators: true }
    );

    if (!product) {
        throw new ApiError(404, "Product not found or not owner");
    }

    res.status(200).json(
        new ApiResponse(200, product, "Product updated successfully")
    );
});

export const deleteProduct = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const seller = req.user?._id;

    if (!seller) throw new ApiError(401, "Unauthorized");
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new ApiError(400, "Invalid product ID");
    }

    const product = await Product.findOneAndDelete({ _id: id, seller });
    if (!product) {
        throw new ApiError(404, "Product not found or not owner");
    }

    res.status(200).json(
        new ApiResponse(200, {}, "Product deleted successfully")
    );
});

export const getProductById = asyncHandler(async (req, res) => {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new ApiError(400, "Invalid product ID");
    }

    const product = await Product.findById(id)
        .populate("seller", "shopName isSellerVerified");

    if (!product) throw new ApiError(404, "Product not found");

    res.status(200).json(
        new ApiResponse(200, product, "Product fetched successfully")
    );
});

export const getProducts = asyncHandler(async (req, res) => {
    const { page = 1, limit = 10, category, isActive } = req.query;

    const filter = {};
    if (category) filter.category = category;
    if (isActive !== undefined) filter.isActive = isActive === "true";

    const products = await Product.find(filter)
        .skip((page - 1) * limit)
        .limit(Number(limit))
        .populate("seller", "shopName isSellerVerified");

    res.status(200).json(
        new ApiResponse(200, products, "Products fetched successfully")
    );
});

export const searchProducts = asyncHandler(async (req, res) => {
    const { q } = req.query;
    if (!q) throw new ApiError(400, "Search query required");

    const products = await Product.find(
        { $text: { $search: q } },
        { score: { $meta: "textScore" } }
    )
        .sort({ score: { $meta: "textScore" } })
        .populate("seller", "shopName isSellerVerified");

    res.status(200).json(
        new ApiResponse(200, products, "Search results fetched")
    );
});

export const getFeaturedProducts = asyncHandler(async (req, res) => {
    const products = await Product.find({ isFeatured: true, isActive: true })
        .limit(10)
        .populate("seller", "shopName isSellerVerified");

    res.status(200).json(
        new ApiResponse(200, products, "Featured products fetched")
    );
});

export const getNewArrivals = asyncHandler(async (req, res) => {
    const products = await Product.find({ isNew: true, isActive: true })
        .sort({ createdAt: -1 })
        .limit(10)
        .populate("seller", "shopName isSellerVerified");

    res.status(200).json(
        new ApiResponse(200, products, "New arrivals fetched")
    );
});

