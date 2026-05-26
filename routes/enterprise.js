import express from "express";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import { fetchEnterpriseById, updateEnterpriseProfile, addProduct, addVariants, addVariantsAttributes} from "../helpers/enterpriseHelpers.js";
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

        const product = await addProduct(form);

        const variantsAdded = await addVariants(variantsForm, product.id);

        await addVariantsAttributes(variantsAdded, variantsForm);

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

router.get("/:id", async(req, res) => {
    try {
        const login_id = req.params.id; 
        const enterprise = await fetchEnterpriseById(login_id);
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
        const enterprise = await updateEnterpriseProfile(form);


        res.json({
            enterprise : enterprise
        });
    } catch(err) {
        res.status(500).json({ error: "Erreur lors de la mise à jour de l'entreprise" });
    }
});



export default router;