import express from "express";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import { fetchCategories, fetchAttributes, fetchBrands } from "../helpers/appDataHelpers.js";

dotenv.config();

const router = express.Router();
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

router.get("/categories", async(req, res) => {
    try {
        const categories = await fetchCategories();
        
        res.json({
            categories : categories
        });
    } catch(err) {
        res.status(500).json({ error: "Erreur lors de la récupération des categories" });
    }
});

router.get("/attributes", async(req, res) => {
    try {
        const attributes = await fetchAttributes();
        
        res.json({
            attributes : attributes
        });
    } catch(err) {
        res.status(500).json({ error: "Erreur lors de la récupération des attributs" });
    }
});

router.get("/brands", async (req, res) => {
    try {
        const brands = await fetchBrands();
        res.json({ brands });
    } catch (err) {
        res.status(500).json({ error: "Erreur lors de la récupération des marques" });
    }
});
export default router;