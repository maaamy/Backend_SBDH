import express from "express";
import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";
import { fetchCustomerById, updateCustomerProfile } from "../helpers/customerHelpers.js";

dotenv.config();

const router = express.Router();
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

router.get("/:id", async(req, res) => {
    try {
        const id = req.params.id; 
        const customer = await fetchCustomerById(id);

        res.json({
            customer : customer
        });
    } catch(err) {
        res.status(500).json({ error: "Erreur lors de la récupération du client" });
    }
});

router.post("/:id", async(req, res) => {
    try {
        const form = req.body;
        const customer = await updateCustomerProfile(form);

        res.json({
            customer : customer
        });
    } catch(err) {
        res.status(500).json({ error: "Erreur lors de la mise à jour du client" });
    }
});

export default router;