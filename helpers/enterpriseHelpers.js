import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

export const fetchEnterpriseById = async (loginId) => {
    const { data, error } = await supabase
        .from("Entreprise")
        .select("id, login_id, nom, email, adresse, siret, ville, code_postal, pays, telephone")
        .eq("login_id",loginId)
        .single();
    
    if(error) throw new Error();

    return data;
};

export const updateEnterpriseProfile = async (form) => {
    const { data, error } = await supabase
        .from("Entreprise")
        .update({
            "nom": form.nom, 
            "siret": form.siret, 
            "adresse": form.adresse, 
            "ville": form.ville,
            "code_postal": form.codePostal, 
            "pays": form.pays,
            "telephone": form.telephone
        })
        .eq("login_id",form.id)
        .select("id, login_id, nom, email, adresse, siret, ville, code_postal, pays, telephone")
        .single();

        
    if(error) throw new Error();

    return data;
};

export const addProduct = async (form ) => {

    const { data, error } = await supabase
        .from("Produit")
        .insert({
            "nom": form.nom, 
            "description": form.description, 
            "categorie_id": form.sousCategorie.id, 
            "entreprise_id": form.entrepriseId
        })
        .select("id")
        .single();

    if (error) throw new Error(error.message);
    return data;
};

export const addVariants = async (variants, productId) => {
    const variantsToInsert = variants.map(v => ({
        produit_id: productId,
        prix: v.prix,
        stock: v.stock,
        sku: v.sku,
        est_active: true,
    }));

    const { data,error } = await supabase
        .from("Variante_produit")
        .insert(variantsToInsert)
        .select("id");

    if (error) throw new Error(error.message);
    return data;
};

export const addVariantsAttributes = async (variantsId, variantsForm) => {
    const varianteAttributs = variantsId.flatMap((variant, index) => {
        const originalVariant = variantsForm[index];
  
        const attributs = Object.values(originalVariant)
            .filter(val => val && typeof val === "object" && !Array.isArray(val))
            .filter(val => val.id && val.nom);

        return attributs.map(attribut => ({
            variante_id: variant.id,
            valeur_attribut_id: attribut.id,
        }));
    });

    const { error } = await supabase
        .from("Variante_valeur_attribut")
        .insert(varianteAttributs);
   
};

export const fetchProductsByEnterpriseId = async (enterpriseId) => {
    const { data, error } = await supabase
    .from("Produit")
    .select(`
        id,
        nom,
        est_actif,
        Categorie (
            id,
            nom,
            parent_id
        ),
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
                    Attribut(
                        id,
                        nom
                    )
                ) 
            )  
        ),
        Image_produit (
            url,
            text_alt
        )
    `)
    .eq("entreprise_id", enterpriseId);

    if (error) throw new Error(error.message);
    return data;
}

export const deleteVariantProductById = async (variantId) => {
    const { data, error } = await supabase
    .from("Variante_produit")
    .delete()
    .eq("id", variantId);

    if (error) throw new Error(error.message);
    return data;
};

export const updateVariantProductById = async (variantId, prix, stock, est_active) => {
    const { data, error } = await supabase
        .from("Variante_produit")
        .update({ prix, stock, est_active })
        .eq("id", variantId)
        .select("id, prix, stock, est_active")
        .single();

    if (error) throw new Error(error.message);
    return data;
};

export const fetchProductsWithAvisByEnterpriseId = async (enterpriseId) => {
    const { data, error } = await supabase
        .from("Produit")
        .select(`
            id,
            nom,
            est_actif,
            Image_produit (url),
            Avis (id)
        `)
        .eq("entreprise_id", enterpriseId);

    if (error) throw new Error(error.message);
    return data;
};
