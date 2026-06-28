import express from "express";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import * as helpers from "../helpers/enterpriseHelpers.js";
import multer from "multer";

dotenv.config();

const router = express.Router();
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);
const upload = multer();

router.post("/add-product",  upload.single("picture"), async(req, res) => {
    try {
        const form = JSON.parse(req.body.form);
        const variantsForm = JSON.parse(req.body.variants);

        const product = await helpers.addProduct(form);

        const variantsAdded = await helpers.addVariants(variantsForm, product.id);

        await helpers.addVariantsAttributes(variantsAdded, variantsForm);

        if (req.file) {
            const filename = `${Date.now()}-${req.file.originalname}`;
            
            await supabase.storage.from("produits-bucket").upload(filename, req.file.buffer, {
                contentType: req.file.mimetype,
            });

            const { data: urlData } = supabase.storage.from("produits-bucket").getPublicUrl(filename);

            await supabase.from("Image_produit").insert({
                produit_id: product.id,
                url: urlData.publicUrl,
                text_alt: req.file.originalname,
            });
        }
         
        res.json({
            produit : product
        });
    } catch(err) {
        res.status(500).json({ error: "Erreur lors de l'ajout d'un produit" });
    }
});

router.get("/products/:id", async(req, res) => {
    try {
        const enterpriseId = req.params.id;
        const products = await helpers.fetchProductsByEnterpriseId(enterpriseId);
        res.json({
            enterprise : {id: enterpriseId, products: products}
        })
    } catch(err) {
        res.status(500).json({ error: "Erreur lors de la récupération des produits d'une entreprise" });
    }

});

router.delete("/product/:id", async(req, res) => {
    try {
        const variantId = req.params.id;
        await helpers.deleteVariantProductById(variantId);

        return res.status(200).json({
            message: "Produit supprimé avec succès",
        });
    } catch(err) {
        res.status(500).json({ error: "Erreur lors de la suppression du produit" });
    }

});

router.put("/variant/:id", async (req, res) => {
    try {
        const variantId = req.params.id;
        const { prix, stock, est_active } = req.body;
        const variant = await helpers.updateVariantProductById(variantId, prix, stock, est_active);
        res.json({ variant });
    } catch (err) {
        res.status(500).json({ error: "Erreur lors de la mise à jour de la variante" });
    }
});

router.get("/avis/:enterpriseId", async (req, res) => {
    try {
        const { enterpriseId } = req.params;
        const products = await helpers.fetchProductsWithAvisByEnterpriseId(enterpriseId);
        res.json({ products });
    } catch (err) {
        res.status(500).json({ error: "Erreur lors de la récupération des avis" });
    }
});

router.get("/:id", async(req, res) => {
    try {
        const login_id = req.params.id; 
        const enterprise = await helpers.fetchEnterpriseById(login_id);
        res.json({
            enterprise : enterprise
        });
    } catch(err) {
        res.status(500).json({ error: "Erreur lors de la récupération de l'entreprise" });
    }
});

router.post("/:id", async(req, res) => {
    try {
        const form = req.body;
        const enterprise = await helpers.updateEnterpriseProfile(form);


        res.json({
            enterprise : enterprise
        });
    } catch(err) {
        res.status(500).json({ error: "Erreur lors de la mise à jour de l'entreprise" });
    }
});



export default router;