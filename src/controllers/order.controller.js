import Order from "../models/order.model.js";
import asyncHandler from "express-async-handler";
import ApiError from "../utils/apiError.js";
import ApiResponse from "../utils/apiResponse.js";

// CREATE ORDER
export const createOrder = asyncHandler(async (req, res) => {
    const userId = req.user._id;

    const { seller, items, shippingAddress, payment } = req.body;

    if (!items || items.length === 0) {
        throw new ApiError(400, "Order must have at least one item");
    }

    const order = await Order.create({
        user: userId,
        seller,
        items,
        shippingAddress,
        payment
    });

    res.status(201).json(
        new ApiResponse(201, order, "Order created successfully")
    );
});

// GET ORDER BY ID
export const getOrderById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const order = await Order.findById(id)
        .populate("user", "name email")
        .populate("seller", "shopName");

    if (!order) throw new ApiError(404, "Order not found");

    // Only owner or seller or admin can view
    if (req.user.role !== "admin" && ![order.user._id.toString(), order.seller._id.toString()].includes(req.user._id.toString())) {
        throw new ApiError(403, "Not authorized to view this order");
    }

    res.status(200).json(
        new ApiResponse(200, order, "Order fetched successfully")
    );
});

// GET ORDERS BY USER
export const getUserOrders = asyncHandler(async (req, res) => {
    const userId = req.user._id;
    const orders = await Order.find({ user: userId })
        .sort({ createdAt: -1 })
        .populate("seller", "shopName");

    res.status(200).json(
        new ApiResponse(200, orders, "User orders fetched successfully")
    );
});

// GET ORDERS BY SELLER
export const getSellerOrders = asyncHandler(async (req, res) => {
    const sellerId = req.user._id;
    const orders = await Order.find({ seller: sellerId })
        .sort({ createdAt: -1 })
        .populate("user", "name email");

    res.status(200).json(
        new ApiResponse(200, orders, "Seller orders fetched successfully")
    );
});

// UPDATE ORDER STATUS
export const updateOrderStatus = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const order = await Order.findById(id);
    if (!order) throw new ApiError(404, "Order not found");

    // Only seller or admin can update certain statuses
    const allowedStatuses = ["CONFIRMED", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED", "RETURNED"];
    if (!allowedStatuses.includes(status)) {
        throw new ApiError(400, "Invalid order status");
    }

    order.orderStatus = status;
    await order.save();

    res.status(200).json(
        new ApiResponse(200, order, "Order status updated successfully")
    );
});

// CANCEL ORDER (USER)
export const cancelOrder = asyncHandler(async (req, res) => {
    const { id } = req.params;

    const order = await Order.findById(id);
    if (!order) throw new ApiError(404, "Order not found");

    // Only user can cancel and only if not yet shipped
    if (order.user.toString() !== req.user._id.toString()) {
        throw new ApiError(403, "Not authorized to cancel this order");
    }
    if (["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(order.orderStatus)) {
        throw new ApiError(400, "Cannot cancel order after shipping");
    }

    order.orderStatus = "CANCELLED";
    await order.save();

    res.status(200).json(
        new ApiResponse(200, order, "Order cancelled successfully")
    );
});

// SEARCH ORDERS (ADMIN)
export const searchOrders = asyncHandler(async (req, res) => {
    const { q } = req.query;

    const orders = await Order.find({
        $or: [
            { orderId: { $regex: q, $options: "i" } },
            { "shippingAddress.fullName": { $regex: q, $options: "i" } }
        ]
    })
        .sort({ createdAt: -1 })
        .populate("user", "name email")
        .populate("seller", "shopName");

    res.status(200).json(
        new ApiResponse(200, orders, "Orders search results fetched")
    );
});

export const updateDeliveryDetails = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { courier, trackingId, expectedDate, deliveredAt } = req.body;

    const order = await Order.findById(id);
    if (!order) throw new ApiError(404, "Order not found");

    // Only seller or admin can update delivery info
    if (req.user._id.toString() !== order.seller.toString() && req.user.role !== "admin") {
        throw new ApiError(403, "Not authorized to update delivery info");
    }

    if (courier) order.delivery.courier = courier;
    if (trackingId) order.delivery.trackingId = trackingId;
    if (expectedDate) order.delivery.expectedDate = expectedDate;
    if (deliveredAt) order.delivery.deliveredAt = deliveredAt;

    await order.save();

    res.status(200).json(new ApiResponse(200, order, "Delivery details updated"));
});


export const confirmOrder = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const order = await Order.findById(id);
    if (!order) throw new ApiError(404, "Order not found");

    if (req.user._id.toString() !== order.seller.toString() && req.user.role !== "admin") {
        throw new ApiError(403, "Not authorized to confirm this order");
    }

    if (order.orderStatus !== "PLACED") {
        throw new ApiError(400, "Order cannot be confirmed at this stage");
    }

    order.orderStatus = "CONFIRMED";
    await order.save();

    res.status(200).json(new ApiResponse(200, order, "Order confirmed"));
});




