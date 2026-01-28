import { Schema, model } from "mongoose";

const orderSchema = new Schema({
    orderId: { type: String, unique: true },

    user: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    seller: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    items: [
        {
            productId: {
                type: Schema.Types.ObjectId,
                required: true
            },
            name: { type: String, required: true },
            price: { type: Number, required: true },
            discount: { type: Number, default: 0 },
            quantity: { type: Number, required: true, min: 1 },
            finalPrice: Number
        }
    ],


    pricing: {
        subtotal: { type: Number, default: 0 },
        discount: { type: Number, default: 0 },
        shippingFee: { type: Number, default: 0 },
        tax: { type: Number, default: 0 },
        totalAmount: { type: Number, default: 0 }
    },

    shippingAddress: {
        fullName: String,
        phone: String,
        addressLine1: String,
        addressLine2: String,
        city: String,
        state: String,
        pincode: String,
        country: String
    },

    payment: {
        method: String,
        status: {
            type: String,
            enum: ["PENDING", "PAID", "FAILED", "REFUNDED"],
            default: "PENDING"
        },
        transactionId: String,
        paidAt: Date
    },

    orderStatus: {
        type: String,
        enum: [
            "PLACED",
            "CONFIRMED",
            "PACKED",
            "SHIPPED",
            "OUT_FOR_DELIVERY",
            "DELIVERED",
            "CANCELLED",
            "RETURNED"
        ],
        default: "PLACED"
    },

    statusHistory: [
        {
            status: String,
            updatedAt: {
                type: Date,
                default: Date.now
            }
        }
    ],

    delivery: {
        expectedDate: Date,
        deliveredAt: Date,
        courier: String,
        trackingId: String
    }

}, { timestamps: true });


orderSchema.pre("save", function (next) {
    if (!this.orderId) {
        this.orderId = `ORD-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    }

    let subtotal = 0;
    this.items.forEach(item => {
        item.finalPrice = (item.price - (item.discount || 0)) * item.quantity;
        subtotal += item.finalPrice;
    });

    this.pricing.subtotal = subtotal;
    this.pricing.totalAmount =
        subtotal +
        this.pricing.shippingFee +
        this.pricing.tax;

    next();
});



orderSchema.pre("validate", function (next) {
    if (!this.items || this.items.length === 0) {
        return next(new Error("Order must have at least one item"));
    }
    next();
});

orderSchema.pre("save", function (next) {
    if (!this.isModified("orderStatus")) return next();

    const lastStatus = this.statusHistory.at(-1)?.status;
    if (lastStatus !== this.orderStatus) {
        this.statusHistory.push({ status: this.orderStatus });
    }

    next();
});




export default model("Order", orderSchema);
