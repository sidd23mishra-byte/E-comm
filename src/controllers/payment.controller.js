import Payment from "../models/payment.model.js";
import Order from "../models/order.model.js";
import asyncHandler from "../utils/asyncHandler.util.js";
import ApiError from "../utils/apiError.js";
import ApiResponse from "../utils/apiResponse.js";

// -------------------------
// CREATE PAYMENT
// -------------------------
export const createPayment = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { orderId, method, amount, notes } = req.body;

  // Validate order
  const order = await Order.findById(orderId);
  if (!order) throw new ApiError(404, "Order not found");

  // Only owner can create payment
  if (order.user.toString() !== userId.toString()) {
    throw new ApiError(403, "Not authorized to pay for this order");
  }

  // Create Payment
  const payment = await Payment.create({
    order: order._id,
    user: userId,
    amount,
    method,
    notes
  });

  // Link payment to order
  order.payment = payment._id;
  await order.save();

  res.status(201).json(new ApiResponse(201, payment, "Payment created successfully"));
});

// -------------------------
// UPDATE PAYMENT STATUS
// -------------------------
export const updatePaymentStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, transactionId } = req.body;

  const payment = await Payment.findById(id).populate("order");
  if (!payment) throw new ApiError(404, "Payment not found");

  // Only admin or order owner can update
  if (req.user.role !== "admin" && payment.user.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Not authorized to update this payment");
  }

  // Update status and transactionId
  if (status) payment.status = status;
  if (transactionId) payment.transactionId = transactionId;

  await payment.save();

  // If PAID, update order status automatically
  if (status === "PAID") {
    const order = await Order.findById(payment.order._id);
    order.orderStatus = "CONFIRMED";
    await order.save();
  }

  res.status(200).json(new ApiResponse(200, payment, "Payment updated successfully"));
});

// -------------------------
// GET PAYMENT BY ID
// -------------------------
export const getPaymentById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const payment = await Payment.findById(id)
    .populate("order")
    .populate("user", "name email");

  if (!payment) throw new ApiError(404, "Payment not found");

  // Only owner or admin can view
  if (req.user.role !== "admin" && payment.user._id.toString() !== req.user._id.toString()) {
    throw new ApiError(403, "Not authorized to view this payment");
  }

  res.status(200).json(new ApiResponse(200, payment, "Payment fetched successfully"));
});

// -------------------------
// GET USER PAYMENTS
// -------------------------
export const getUserPayments = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const payments = await Payment.find({ user: userId }).populate("order");

  res.status(200).json(new ApiResponse(200, payments, "User payments fetched successfully"));
});

// -------------------------
// REFUND PAYMENT
// -------------------------
export const refundPayment = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const payment = await Payment.findById(id).populate("order");
  if (!payment) throw new ApiError(404, "Payment not found");

  // Only admin can refund
  if (req.user.role !== "admin") throw new ApiError(403, "Only admin can refund");

  if (payment.status !== "PAID") throw new ApiError(400, "Cannot refund unpaid payment");

  payment.status = "REFUNDED";
  payment.refundedAt = new Date();
  await payment.save();

  // Update order status as returned/cancelled
  const order = await Order.findById(payment.order._id);
  order.orderStatus = "RETURNED";
  await order.save();

  res.status(200).json(new ApiResponse(200, payment, "Payment refunded successfully"));
});
