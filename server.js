import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import customerRoutes from "./routes/customer.js";
import enterpriseRoutes from "./routes/enterprise.js";
import appDataRoutes from "./routes/appData.js";
import productRouter from "./routes/product.js";


import cookieParser from "cookie-parser";

dotenv.config();

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use(cors({
    origin: "http://localhost:5173",
    credentials: true,
}));

app.use("/api/auth", authRoutes);
app.use("/api/profil", customerRoutes);
app.use("/api/profil-entreprise", enterpriseRoutes);
app.use("/api/app-data", appDataRoutes);
app.use("/api/produits", productRouter);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));