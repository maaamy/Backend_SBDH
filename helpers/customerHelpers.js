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
        .select("login_id, nom, prenom, email, adresse, date_naissance, ville, code_postal, pays, adresse2, telephone")
        .eq("login_id",id)
        .single();
    
    if(error) throw new Error();

    return data;
}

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
        .select("login_id, nom, prenom, email, adresse, date_naissance, ville, code_postal, pays, adresse2, telephone")
        .single();

    if(error) throw new Error();

    return data;
}
