import express from "express";
import * as helpers from "../helpers/productHelpers.js";

const router = express.Router();

router.get("/", async (req, res) => {
    try {
        const products = await helpers.fetchAllProducts();
        res.json({ products });
    } catch (err) {
        res.status(500).json({ error: "Erreur lors de la récupération des produits" });
    }
});

router.get("/:id", async (req, res) => {
    try {
        const productId = req.params.id;
        const product = await helpers.fetchProductById(productId);
        res.json({ product });
    } catch (err) {
        res.status(500).json({ error: "Erreur lors de la récupération du produit" });
    }
});

export default router;