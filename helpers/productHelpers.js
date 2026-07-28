import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

const PRODUCT_SELECT = `
    id,
    nom,
    description,
    est_actif,
    Categorie (id, nom, parent_id),
    Marque (id, nom),
    Variante_produit (
        id,
        prix,
        sku,
        stock,
        est_active,
        Variante_valeur_attribut (
            Valeur_attribut (
                id,
                nom,
                Attribut (id, nom)
            )
        )
    ),
    Image_produit (url, text_alt)
`;

export const fetchAllProducts = async () => {
    const { data, error } = await supabase
        .from("Produit")
        .select(PRODUCT_SELECT)
        .eq("est_actif", true);

    if (error) throw new Error(error.message);
    return data;
};

export const fetchProductById = async (productId) => {
    const { data, error } = await supabase
        .from("Produit")
        .select(PRODUCT_SELECT)
        .eq("id", productId)
        .single();

    if (error) throw new Error(error.message);
    return data;
};