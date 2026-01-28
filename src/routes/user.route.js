import { Router } from "express";
import {
    userRegister,
    verifyUserEmail,
    resendVerificationOTP,
    loginUser,
    logoutUser,
    deleteUser,
    getUserProfile,
    updateUserProfile,
    applySeller,
    verifySeller,
    adminRegister,
    adminOnlyRoute
} from "../controllers/user.controller.js";

import {
    validateAuth,
    authorizeRoles
} from "../middlewares/auth.middleware.js";

const router = Router();

/* ================= AUTH ROUTES ================= */

router.post("/register", userRegister);
router.post("/verify-email", verifyUserEmail);
router.post("/resend-otp", resendVerificationOTP);
router.post("/login", loginUser);
router.post("/logout", validateAuth, logoutUser);

/* ================= USER ROUTES ================= */

router.get("/me", validateAuth, getUserProfile);
router.put("/me", validateAuth, updateUserProfile);
router.delete("/me", validateAuth, deleteUser);

/* ================= SELLER ROUTES ================= */

router.post(
    "/seller/apply",
    validateAuth,
    authorizeRoles("user"),
    applySeller
);

router.patch(
    "/seller/:id/verify",
    validateAuth,
    authorizeRoles("admin"),
    verifySeller
);

/* ================= ADMIN ROUTES ================= */

router.post("/admin/register", adminRegister);

router.get(
    "/admin/only",
    validateAuth,
    authorizeRoles("admin"),
    adminOnlyRoute
);

export default router;
