import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

export const fetchCustomerById = async (id) => {
    const { data, error } = await supabase
        .from("Client")
        .select("id, login_id, nom, prenom, email, adresse, date_naissance, ville, code_postal, pays, adresse2, telephone")
        .eq("login_id", id)
        .single();
    
    if(error) throw new Error();
    return data;
};

export const updateCustomerProfile = async (form) => {
    const { data, error } = await supabase
        .from("Client")
        .update({
            "nom": form.nom, 
            "prenom": form.prenom, 
            "adresse": form.adresse, 
            "adresse2": form.adresse2, 
            "ville": form.ville,
            "code_postal": form.codePostal, 
            "pays": form.pays,
            "date_naissance": `${form.annee}-${String(form.mois).padStart(2, "0")}-${String(form.jour).padStart(2, "0")}`,
            "telephone": form.telephone
        })
        .eq("login_id",form.id)
        .select("id, login_id, nom, prenom, email, adresse, date_naissance, ville, code_postal, pays, adresse2, telephone")
        .single();

    if (error) throw new Error();
    return data;
};

export const fetchCartByClientId = async (clientId) => {
    const { data, error } = await supabase
        .from("Panier")
        .select(`
            id,
            quantite,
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
                ),
                Produit (
                    id,
                    nom,
                    Image_produit (url)
                )
            )
        `)
        .eq("client_id", clientId)
        .is("deleted_at", null)
        .eq("statut", "ACTIF");

    if (error) throw new Error(error.message);
    return data;
};

export const addToCart = async (clientId, variantId, quantity = 1) => {
    const { data: existing } = await supabase
        .from("Panier")
        .select("id, quantite")
        .eq("client_id", clientId)
        .eq("variante_id", variantId)
        .is("deleted_at", null)
        .single();

    if (existing) {
        const { data, error } = await supabase
            .from("Panier")
            .update({ quantite: existing.quantite + quantity })
            .eq("id", existing.id)
            .select()
            .single();
        if (error) throw new Error(error.message);
        return data;
    }

    const { data, error } = await supabase
        .from("Panier")
        .insert({ client_id: clientId, variante_id: variantId, quantite: quantity, statut: "ACTIF" })
        .select()
        .single();
    if (error) throw new Error(error.message);
    return data;
};

export const updateCartItem = async (cartItemId, quantity) => {
    const { data, error } = await supabase
        .from("Panier")
        .update({ quantite: quantity })
        .eq("id", cartItemId)
        .select()
        .single();
    if (error) throw new Error(error.message);
    return data;
};

export const removeCartItem = async (cartItemId) => {
    const { error } = await supabase
        .from("Panier")
        .update({ statut: "SUPPRIME", deleted_at: new Date().toISOString() })
        .eq("id", cartItemId);
    if (error) throw new Error(error.message);
};

export const createOrder = async (clientId, cartItems, total, adresseLivraison) => {
    const { data: commande, error: commandeError } = await supabase
        .from("Commande")
        .insert({
            client_id: clientId,
            statut: "EN_ATTENTE",
            total,
            adresse_livraison: adresseLivraison,
        })
        .select()
        .single();

    if (commandeError) throw new Error(commandeError.message);

    const lignes = cartItems.map((item) => ({
        commande_id: commande.id,
        variante_id: item.variantId,
        quantite: item.quantity,
        prix_unitaire: item.prix,
    }));

    const { error: lignesError } = await supabase
        .from("Ligne_commande")
        .insert(lignes);

    if (lignesError) throw new Error(lignesError.message);

    const cartItemIds = cartItems.map((item) => item.cartItemId);
    await supabase
        .from("Panier")
        .update({ statut: "VALIDE", deleted_at: new Date().toISOString() })
        .in("id", cartItemIds);

    const { data: lignesData } = await supabase
        .from("Ligne_commande")
        .select(`Variante_produit (Produit (Entreprise (login_id)))`)
        .eq("commande_id", commande.id);

    const enterpriseLoginIds = [...new Set(
        lignesData
            ?.flatMap(l => l.Variante_produit?.Produit?.Entreprise?.login_id)
            .filter(Boolean)
    )];

    for (const loginId of enterpriseLoginIds) {
        await supabase.from("Notification").insert({
            user_id: loginId,
            titre: "Nouvelle commande",
            message: `Une nouvelle commande de ${total.toFixed(2)}€ vient d'être passée.`,
            type: "COMMANDE",
        });
    }

    const { data: client } = await supabase
        .from("Client")
        .select("login_id")
        .eq("id", clientId)
        .single();

    if (client) {
        await supabase.from("Notification").insert({
            user_id: client.login_id,
            titre: "Commande passée",
            message: `Votre commande de ${total.toFixed(2)}€ a bien été enregistrée et est en attente de confirmation.`,
            type: "COMMANDE",
        });
    }

    return commande;
};

export const fetchOrdersByClientId = async (clientId) => {
    const { data, error } = await supabase
        .from("Commande")
        .select(`
            id,
            statut,
            total,
            adresse_livraison,
            created_at,
            Ligne_commande (
                id,
                quantite,
                prix_unitaire,
                Variante_produit (
                    id,
                    Produit (
                        id,
                        nom,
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
        .eq("client_id", clientId)
        .order("created_at", { ascending: false });

    if(error) throw new Error(error.message);
    return data;
};

export const cancelOrder = async (orderId) => {
    const { data: commande, error: fetchError } = await supabase
        .from("Commande")
        .select("client_id, total")
        .eq("id", orderId)
        .eq("statut", "EN_ATTENTE")
        .single();

    if (fetchError) throw new Error(fetchError.message);

    const { data, error } = await supabase
        .from("Commande")
        .update({ statut: "ANNULEE", updated_at: new Date().toISOString() })
        .eq("id", orderId)
        .select()
        .single();

    if (error) throw new Error(error.message);

    const { data: client } = await supabase
        .from("Client")
        .select("login_id")
        .eq("id", commande.client_id)
        .single();

    if (client) {
        await supabase.from("Notification").insert({
            user_id: client.login_id,
            titre: "Commande annulée",
            message: `Votre commande de ${commande.total.toFixed(2)}€ a été annulée.`,
            type: "STATUT",
        });
    }

    return data;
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

export const addReview = async (clientId, productId, commentaire, note) => {
    const { data, error } = await supabase
        .from("Avis")
        .insert({
            client_id: clientId,
            produit_id: productId,
            commentaire,
            note,
        })
        .select()
        .single();

    if (error) throw new Error(error.message);
    return data;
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