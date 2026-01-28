import express from 'express';
import dotenv from "dotenv";
import connectDB from './src/config/db.js';
import CORS from 'cors';
import cookieParser from 'cookie-parser';

dotenv.config();

const app = express();


app.use(CORS());
app.use(express.json());
app.use(cookieParser()); 

connectDB().then(() => {
    app.listen(process.env.PORT, () => {
        console.log(`Server running on PORT: ${process.env.PORT}`);
    });
})



import userRoutes from './src/routes/user.route.js';
import productRoutes from './src/routes/product.routes.js';


app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);