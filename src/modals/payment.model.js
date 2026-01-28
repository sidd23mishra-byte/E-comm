import { Schema, model } from "mongoose";

const paymentSchema = new Schema(
  {
    order: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    amount: {
      type: Number,
      required: true
    },
    method: {
      type: String,
      enum: ["COD", "CARD", "UPI", "WALLET"],
      required: true
    },
    status: {
      type: String,
      enum: ["PENDING", "PAID", "FAILED", "REFUNDED"],
      default: "PENDING"
    },
    transactionId: {
      type: String
    },
    paidAt: {
      type: Date
    },
    refundedAt: {
      type: Date
    },
    notes: {
      type: String
    }
  },
  { timestamps: true }
);

// Optional: hook to auto-set `paidAt` when status changes to PAID
paymentSchema.pre("save", function (next) {
  if (this.isModified("status") && this.status === "PAID" && !this.paidAt) {
    this.paidAt = new Date();
  }
  next();
});

export default model("Payment", paymentSchema);
