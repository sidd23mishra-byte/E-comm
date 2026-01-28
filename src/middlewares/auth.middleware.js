import  asyncHandler  from "../utils/asyncHandler.util.js";
import jwt from "jsonwebtoken"
import  ApiError  from "../utils/apiError.util.js";


export const validateAuth = asyncHandler((req, res, next) => {
    try {
        const token = req.cookies?.accessToken || req.header("Authorization")?.replace("Bearer ", "")
        if (!token) {
            throw new ApiError(401, "Unauthorized request")
        }
        const decodedToken = jwt.verify(token, process.env.JWT_SECRET);
        if (!decodedToken) {
            throw new ApiError(401, "Invalid Access Token");
        }
        req.user = decodedToken;
        next();
    } catch (error) {
        throw new ApiError(401, error?.message || "Invalid access token");
    }

});

export const AdminVerify = asyncHandler((req, res, next) => {
    if (req.user.role !== "admin") {
        throw new ApiError(403, "Access denied, Admins only");
    }
    next();
});


export const authorizeRoles = (...roles) => {
    return (req, res, next) => {
        if (!req.user || !roles.includes(req.user.role)) {
            throw new ApiError(403, "Access denied");
        }
        next();
    };
};

