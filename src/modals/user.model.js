import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

const userSchema = new mongoose.Schema(
    {
        username: {
            type: String,
            required: true,
            minlength: 3,
            maxlength: 20,
            trim: true
        },
        email: {
            type: String,
            required: true,
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Invalid email"]
        },
        phone: {
            type: String,
            trim: true
        },
        password: {
            type: String,
            required: true,
            minlength: 6,
            select: false

        },
        role: {
            type: String,
            enum: ["user", "seller", "admin"],
            default: "user"
        },
        isEmailVerified: {
            type: Boolean,
            default: false
        },
        emailOTP: {
            type: String,
            select: false
        },
        emailOTPExpiry: Date,
        isActive: {
            type: Boolean,
            default: true
        },
        refreshToken: String,

        addresses: [
            {
                name: String,
                phone: String,
                street: String,
                city: String,
                state: String,
                postalCode: String,
                country: {
                    type: String,
                    default: "India"
                },
                isDefault: { type: Boolean, default: false }
            }
        ],
        shopName: {
            type: String,
            trim: true,
            required: function () {
                return this.role === "seller";
            },
        },

        shopDescription: {
            type: String,
            trim: true,
        },

        gstNumber: {
            type: String,
            uppercase: true,
        },


        isSellerVerified: {
            type: Boolean,
            default: false,
        },

        sellerRating: {
            type: Number,
            default: 0,
        },

        passwordResetOTP: {
            type: String,
            select: false
        },
        passwordResetOTPExpiry: Date
    },
    { timestamps: true }
);


userSchema.pre("save", async function () {
    if (!this.isModified("password")) return;
    this.password = await bcrypt.hash(
        this.password,
        Number(process.env.BCRYPT_SALT_ROUNDS) || 10
    );
});

userSchema.methods.comparePassword = function (enteredPassword) {
    return bcrypt.compare(enteredPassword, this.password);
};

userSchema.methods.generateJWT = function () {
    return jwt.sign(
        { _id: this._id, role: this.role },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRES_IN }
    );
};

userSchema.methods.generateRefreshToken = function () {
    return jwt.sign(
        { _id: this._id },
        process.env.REFRESH_TOKEN_SECRET,
        { expiresIn: process.env.REFRESH_TOKEN_EXPIRY }
    );
};
const User = mongoose.model("User", userSchema);
export default User;