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
            "entreprise_id": form.entrepriseId,
            "marque_id": form.marque?.id ?? null,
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
        Marque (
            id,
            nom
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
};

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

export const fetchOrdersByEnterpriseId = async (enterpriseId) => {
    const { data, error } = await supabase
        .from("Commande")
        .select(`
            id,
            statut,
            total,
            adresse_livraison,
            created_at,
            Client (id, nom, prenom, email, login_id),
            Ligne_commande (
                id,
                quantite,
                prix_unitaire,
                Variante_produit (
                    id,
                    stock,
                    Produit (
                        id,
                        nom,
                        entreprise_id,
                        Image_produit (url)
                    ),
                    Variante_valeur_attribut (
                        Valeur_attribut (
                            id,
                            nom,
                            Attribut (id, nom)
                        )
                    )
                )
            )
        `)
        .eq("Ligne_commande.Variante_produit.Produit.entreprise_id", enterpriseId)
        .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return data;
};

export const updateOrderStatus = async (orderId, statut) => {
    const { data: commande, error: fetchError } = await supabase
        .from("Commande")
        .select("total, client_id, Client (login_id)")
        .eq("id", orderId)
        .single();

    if (fetchError) throw new Error(fetchError.message);

    const { data, error } = await supabase
        .from("Commande")
        .update({ statut, updated_at: new Date().toISOString() })
        .eq("id", orderId)
        .select()
        .single();

    if (error) throw new Error(error.message);

    const STATUS_MESSAGES = {
        "EXPEDIEE": "Votre commande a été expédiée et est en route !",
        "LIVREE": "Votre commande a été livrée. Merci pour votre achat !",
    };

    if (commande.Client?.login_id && STATUS_MESSAGES[statut]) {
        await supabase.from("Notification").insert({
            user_id: commande.Client.login_id,
            titre: statut === "EXPEDIEE" ? "Commande expédiée" : "Commande livrée",
            message: STATUS_MESSAGES[statut],
            type: "STATUT",
        });
    }

    return data;
};

export const confirmOrderAndDecrementStock = async (orderId, enterpriseLoginId) => {
    const { data: commande, error } = await supabase
        .from("Commande")
        .select(`
            total,
            Client (id, login_id),
            Ligne_commande (
                quantite,
                Variante_produit (id, stock, Produit (nom, entreprise_id, Entreprise (login_id)))
            )
        `)
        .eq("id", orderId)
        .single();

    if (error) throw new Error(error.message);

    for (const ligne of commande.Ligne_commande) {
        const newStock = Math.max(0, ligne.Variante_produit.stock - ligne.quantite);
        await supabase
            .from("Variante_produit")
            .update({ stock: newStock })
            .eq("id", ligne.Variante_produit.id);

        const enterpriseLoginId = ligne.Variante_produit.Produit?.Entreprise?.login_id;
        if (enterpriseLoginId) {
            if (newStock === 0) {
                await supabase.from("Notification").insert({
                    user_id: enterpriseLoginId,
                    titre: "Rupture de stock",
                    message: `Le produit "${ligne.Variante_produit.Produit.nom}" est en rupture de stock.`,
                    type: "STOCK",
                });
            } else if (newStock <= 3) {
                await supabase.from("Notification").insert({
                    user_id: enterpriseLoginId,
                    titre: "Stock faible",
                    message: `Le produit "${ligne.Variante_produit.Produit.nom}" n'a plus que ${newStock} unité(s) en stock.`,
                    type: "STOCK",
                });
            }
        }
    }

    const { data: updated, error: updateError } = await supabase
        .from("Commande")
        .update({ statut: "CONFIRMEE", updated_at: new Date().toISOString() })
        .eq("id", orderId)
        .select()
        .single();

    if (updateError) throw new Error(updateError.message);

    if (commande.Client?.login_id) {
        await supabase.from("Notification").insert({
            user_id: commande.Client.login_id,
            titre: "Commande confirmée",
            message: `Votre commande de ${commande.total.toFixed(2)}€ a été confirmée !`,
            type: "STATUT",
        });
    }

    return updated;
};

export const cancelOrderAndIncrementStock = async (orderId) => {
    const { data: commande, error } = await supabase
        .from("Commande")
        .select(`
            total,
            Client (id, login_id),
            Ligne_commande (
                quantite,
                Variante_produit (id, stock)
            )
        `)
        .eq("id", orderId)
        .single();

    if (error) throw new Error(error.message);

    for (const ligne of commande.Ligne_commande) {
        const newStock = ligne.Variante_produit.stock + ligne.quantite;
        await supabase
            .from("Variante_produit")
            .update({ stock: newStock })
            .eq("id", ligne.Variante_produit.id);
    }

    const { data: updated, error: updateError } = await supabase
        .from("Commande")
        .update({ statut: "ANNULEE", updated_at: new Date().toISOString() })
        .eq("id", orderId)
        .select()
        .single();

    if (updateError) throw new Error(updateError.message);

    if (commande.Client?.login_id) {
        await supabase.from("Notification").insert({
            user_id: commande.Client.login_id,
            titre: "Commande annulée",
            message: `Votre commande de ${commande.total.toFixed(2)}€ a été annulée par l'entreprise.`,
            type: "STATUT",
        });
    }

    return updated;
};

export const fetchNotifications = async (userId) => {
    const { data, error } = await supabase
        .from("Notification")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return data;
};

export const markNotificationAsRead = async (notificationId) => {
    const { error } = await supabase
        .from("Notification")
        .update({ lu: true })
        .eq("id", notificationId);

    if (error) throw new Error(error.message);
};

export const fetchReviewsByProductId = async (productId) => {
    const { data, error } = await supabase
        .from("Avis")
        .select(`
            id,
            commentaire,
            note,
            created_at,
            Client (id, nom, prenom)
        `)
        .eq("produit_id", productId)
        .order("created_at", { ascending: false });

    if (error) throw new Error(error.message);
    return data;
};

export const toggleProductActive = async (productId, isActive) => {
    const { data, error } = await supabase
        .from("Produit")
        .update({ est_actif: isActive })
        .eq("id", productId)
        .select()
        .single();

    if (error) throw new Error(error.message);

    await supabase
        .from("Variante_produit")
        .update({ est_active: isActive })
        .eq("produit_id", productId);

    return data;
};

export const addVariantToProduct = async (productId, variant) => {
    const { data, error } = await supabase
        .from("Variante_produit")
        .insert({
            produit_id: productId,
            prix: variant.prix,
            stock: variant.stock,
            sku: variant.sku,
            est_active: true,
        })
        .select("id")
        .single();

    if (error) throw new Error(error.message);

    if (variant.attributs?.length) {
        const attributs = variant.attributs.map((att) => ({
            variante_id: data.id,
            valeur_attribut_id: att.id,
        }));

        await supabase
            .from("Variante_valeur_attribut")
            .insert(attributs);
    }

    return data;
};