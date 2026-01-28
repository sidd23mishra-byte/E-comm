import mongoose from "mongoose";
const { Schema, model } = mongoose;

const productSchema = new Schema({
    name: {
        type: String,
        required: true,
        trim: true,
    },
    variants: [
        {
            color: String,
            size: String,
            sku: { type: String, unique: true, sparse: true },
            price: Number,
            stock: Number,
        }
    ],
    description: {
        type: String,
        required: true,
        trim: true,
    },
    brand: {
        type: String,
        trim: true,
    },
    price: {
        type: Number,
        required: true,
        min: 0,
    },
    discountType: {
        type: String,
        enum: ["percent", "amount"],
        default: "amount",
    },
    discount: {
        type: Number,
        min: 0,
        default: 0,
    },
    category: {
        type: String,
        required: true,
        trim: true,
    },
    tags: [String], // useful for search/filtering
    stock: {
        type: Number,
        required: true,
        min: 0,
    },
    images: [
        {
            url: {
                type: String,
                required: true,
            },
            altText: String,
        }
    ],
    isActive: {
        type: Boolean,
        default: true,
    },
    isFeatured: {
        type: Boolean,
        default: false,
    },
    isNewProduct: {
        type: Boolean,
        default: true,
    },

    seller: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
    },
    weight: Number, // in grams or kg
    dimensions: {
        length: Number,
        width: Number,
        height: Number,
    },
    reviews: [
        {
            user: {
                type: Schema.Types.ObjectId,
                ref: "User",
                required: true,
            },
            rating: {
                type: Number,
                required: true,
                min: 1,
                max: 5,
            },
            img: [String], // multiple images per review
            comment: String,
            createdAt: {
                type: Date,
                default: Date.now,
            }
        }
    ]
}, {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
});

// Virtual field for average rating
productSchema.virtual('averageRating').get(function () {
    if (!this.reviews.length) return 0;
    const sum = this.reviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / this.reviews.length).toFixed(1);
});

productSchema.virtual("variantsFinalPrice").get(function () {
    return this.variants.map(v => {
        if (!v.price) return 0;
        let final = v.price;
        if (this.discountType === "percent") final = v.price * (1 - this.discount / 100);
        else if (this.discountType === "amount") final = v.price - this.discount;
        return Math.max(0, +final.toFixed(2));
    });
});



productSchema.virtual("totalStock").get(function () {
    if (!this.variants.length) return this.stock;
    return this.variants.reduce((acc, v) => acc + (v.stock || 0), 0);
});

productSchema.index({ name: "text", description: "text", category: 1, tags: 1 });


const Product = model("Product", productSchema);

export default Product;
