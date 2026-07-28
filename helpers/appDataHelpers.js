import { createClient } from "@supabase/supabase-js";
import dotenv from "dotenv";

dotenv.config();
const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
);

export const fetchCategories = async () => {
    const { data, error } = await supabase
      .from("Categorie")
      .select(`
        id, nom,
        sousCategories:Categorie!parent_id (
          id,
          nom
        )
      `)
      .is("parent_id", null);
    
    if(error) throw new Error();
    return data;
};

export const fetchAttributes = async () => {
  const { data, error } = await supabase
    .from("Attribut")
    .select(`
      id, nom,
      valeurs:Valeur_attribut (
        id,
        nom
      )
    `);

  if (error) throw new Error(error.message);
  return data;
};

export const fetchBrands = async () => {
  const { data, error } = await supabase
    .from("Marque")
    .select("id, nom")
    .order("nom", { ascending: true });

  if (error) throw new Error(error.message);
  return data;
};