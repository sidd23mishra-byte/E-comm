import User from "../modals/user.model.js";
import ApiError from "../utils/apiError.util.js";
import ApiResponse from "../utils/apiResponse.util.js";
import asyncHandler from "../utils/asyncHandler.util.js";
import { sendEmail } from "../utils/email.util.js"; // <- fixed import
import { generateOTP, verifyOTP, hashOTP } from "../utils/otp.util.js";

const userRegister = asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        throw new ApiError(400, "All fields are required");
    }

    const existUser = await User.findOne({ email });
    if (existUser) {
        throw new ApiError(409, "User already exists");
    }

    const otp = generateOTP();
    const hashedOTP = await hashOTP(otp);

    // Send OTP email
    await sendEmail({
        to: email,
        subject: "Verify your email",
        html: `
      <h2>Email Verification</h2>
      <p>Your OTP is <b>${otp}</b></p>
      <p>This OTP is valid for 10 minutes.</p>
    `,
    });

    // Create user in DB
    const newUser = await User.create({
        username: name,
        email,
        password,
        emailOTP: hashedOTP,
        emailOTPExpiry: Date.now() + 10 * 60 * 1000,
        isEmailVerified: false,
        isActive: true,
    });

    res.status(201).json(
        new ApiResponse(
            201,
            { email: newUser.email },
            "User registered successfully. Please verify your email."
        )
    );
});



const verifyUserEmail = asyncHandler(async (req, res) => {
    const { email, otp } = req.body;
    const user = await User.findOne({ email }).select("+emailOTP +emailOTPExpiry");
    if (!user) throw new ApiError(404, "User not found");
    console.log(user.emailOTP);

    if (!user.emailOTP) {
        throw new ApiError(400, "No OTP found. Please request a new one.");
    }

    if (user.emailOTPExpiry < Date.now()) {
        throw new ApiError(400, "OTP has expired. Please request a new one.");
    }
    const isValid = await verifyOTP(otp, user.emailOTP);
    if (!isValid) {
        throw new ApiError(400, "Invalid OTP");
    }

    // Mark user as verified
    user.isEmailVerified = true;
    user.emailOTP = undefined;
    user.emailOTPExpiry = undefined;
    await user.save();


    res.status(200).json(
        new ApiResponse(200, null, "Email verified successfully")
    );
});

const resendVerificationOTP = asyncHandler(async (req, res) => {
    const { email } = req.body;

    if (!email) {
        throw new ApiError(400, "Email is required");
    }

    const user = await User.findOne({ email }).select("+emailOTP +emailOTPExpiry");
    if (!user) {
        throw new ApiError(404, "User not found");
    }

    if (user.isEmailVerified) {
        throw new ApiError(400, "User already verified");
    }

    // Generate OTP
    const otp = generateOTP();
    const hashedOTP = await hashOTP(otp);

    // Update OTP and expiry in DB
    user.emailOTP = hashedOTP;
    user.emailOTPExpiry = Date.now() + 10 * 60 * 1000; // 10 minutes
    await user.save(); // ✅ ensure saved before sending email

    try {
        // Send OTP email
        await sendEmail({
            to: email,
            subject: "Verify your email",
            html: `
        <h2>Email Verification</h2>
        <p>Your OTP is <b>${otp}</b></p>
        <p>This OTP is valid for 10 minutes.</p>
      `,
        });
    } catch (err) {
        console.error("Failed to send OTP email:", err);
        throw new ApiError(500, "Failed to send OTP email. Please try again.");
    }

    res.status(200).json(
        new ApiResponse(200, null, "Verification OTP resent successfully")
    );
});



const loginUser = asyncHandler(async (req, res) => {
    // Login logic here
    const { email, password } = req.body;

    if (!email || !password) {
        throw new ApiError(400, "All fields are required");
    }
    const user = await User.findOne({ email }).select("+password");
    if (!user) {
        throw new ApiError(404, "User not found");
    }
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
        throw new ApiError(400, "Invalid credentials");
    }
    if (!user.isEmailVerified) {
        throw new ApiError(400, "Please verify your email to login");
    }
    // Generate JWT token
    const token = user.generateJWT();

    res.cookie("accessToken", token, {
        httpOnly: true,
        secure: false,
        sameSite: "strict",
        maxAge: 1 * 24 * 60 * 60 * 1000 // 7 days
    });

    res.status(200).json(
        new ApiResponse(200, { token }, "Login successful")
    );

});

const logoutUser = asyncHandler(async (req, res) => {
    // Remove refresh token from DB if needed
    await User.findByIdAndUpdate(req.user._id, {
        $unset: { refreshToken: 1 }
    });

    res.clearCookie("accessToken", {
        httpOnly: true,
        secure: false,
        sameSite: "strict"
    });

    res.status(200).json(new ApiResponse(200, {}, "User logged out"));
});

const deleteUser = asyncHandler(async (req, res) => {
    await User.findByIdAndDelete(req.user._id);
    res.clearCookie("accessToken");
    res.status(200).json(new ApiResponse(200, {}, "User deleted successfully"));
});

const getUserProfile = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).select("-password -emailOTP -emailOTPExpiry -refreshToken");
    res.status(200).json(new ApiResponse(200, user, "User profile fetched successfully"));
});

const updateUserProfile = asyncHandler(async (req, res) => {
    const { name, password } = req.body;
    const user = await User.findById(req.user._id);
    if (name) user.username = name;
    if (password) user.password = password;
    await user.save();
    res.status(200).json(new ApiResponse(200, {}, "User profile updated successfully"));
});

export const applySeller = asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id);

    if (!user) throw new ApiError(404, "User not found");
    if (!user.isEmailVerified) {
        throw new ApiError(403, "Verify email before applying as seller");
    }
    if (user.role === "seller") {
        throw new ApiError(409, "Already a seller");
    }

    const { shopName, shopDescription, gstNumber } = req.body;
    if (!shopName) throw new ApiError(400, "Shop name is required");

    user.role = "seller";
    user.shopName = shopName;
    user.shopDescription = shopDescription;
    user.gstNumber = gstNumber;
    user.isSellerVerified = false;

    await user.save();

    res.status(201).json(
        new ApiResponse(201, {
            role: user.role,
            shopName: user.shopName,
            isSellerVerified: user.isSellerVerified
        }, "Seller application submitted")
    );
});

export const verifySeller = asyncHandler(async (req, res) => {
    const sellerId = req.params.id;

    const seller = await User.findById(sellerId);
    if (!seller || seller.role !== "seller") {
        throw new ApiError(404, "Seller not found");
    }

    seller.isSellerVerified = true;
    await seller.save();

    res.json(new ApiResponse(200, seller, "Seller verified successfully"));
});

const adminRegister = asyncHandler(async (req, res) => {
    const { name, email, password, secretKey } = req.body;
    const adminExists = await User.findOne({ role: "admin" });
    if (adminExists) {
        throw new ApiError(403, "Admin already exists");
    }

    if (secretKey !== process.env.ADMIN_SECRET_KEY) {
        throw new ApiError(403, "Unauthorized admin creation");
    }

    const existUser = await User.findOne({ email });
    if (existUser) {
        throw new ApiError(409, "User already exists");
    }

    const admin = await User.create({
        username: name,
        email,
        password,
        role: "admin",
        isEmailVerified: true,
        isActive: true,
    });

    res.status(201).json(
        new ApiResponse(201, admin, "Super admin created")
    );
});

const adminOnlyRoute = asyncHandler(async (req, res) => {
    if (req.user.role !== "admin") {
        throw new ApiError(403, "Access denied, Admins only");
    }
    res.status(200).json(new ApiResponse(200, {}, "Welcome to the admin-only route"));
});

export {
    userRegister,
    verifyUserEmail,
    resendVerificationOTP,
    loginUser,
    logoutUser,
    deleteUser,
    getUserProfile,
    updateUserProfile,
    adminRegister,
    adminOnlyRoute
}