import multer from "multer";
import path from "path";

// Store uploaded files in ./public/temp with original name
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, "./public/temp"); // temp folder
    },
    filename: (req, file, cb) => {
        // keep original name, replace spaces with _
        const ext = path.extname(file.originalname);
        const name = path.basename(file.originalname, ext).replace(/\s+/g, "_");
        cb(null, `${name}${ext}`);
    }
});

// Create Multer upload middleware
export const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max size
    fileFilter: (req, file, cb) => {
        const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
        if (!allowedTypes.includes(file.mimetype)) {
            return cb(new Error("Only images are allowed"));
        }
        cb(null, true);
    }
});
