import { supabase } from "../lib/supabase";

export interface Opp {
  id: string;
  titre: string;
  article: string | null;
  cover: string | null;

  organisation: string | null;
  categorie: string | null;
  lieu: string | null;
  slug: string | null;
  resume: string | null;

  eligibilite: string | null;
  instructionsc: string | null;

  lienc: string | null;
  emailc: string | null;
  date_limite: string | null;

  publie: boolean;
  created_at: string;
  updated_at: string;
}

export type OppInput = Partial<
  Omit<Opp, "id" | "created_at" | "updated_at">
> & {
  titre: string;
};

// RECUPERER TOUTES LES OPPORTUNITES

export async function getOpps(): Promise<Opp[]> {
  const { data, error } = await supabase
    .from("opps")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    console.error("Erreur lors du chargement des opportunités :", error);
    throw error;
  }

  return (data ?? []) as Opp[];
}

// RECUPERER LES OPPORTUNITES PUBLIEES

export async function getPublishedOpps(): Promise<Opp[]> {
  const opps = await getOpps();
  return opps.filter((opp) => opp.publie);
}

// RECUPERER UNE OPPORTUNITE PAR ID

export async function getOppById(id: string): Promise<Opp> {
  const opp = (await getOpps()).find((item) => item.id === id);
  if (!opp) {
    const error = new Error(`Opportunité introuvable : ${id}`);
    console.error("Erreur lors de la récupération de l'opportunité :", error);
    throw error;
  }
  return opp;
}

// CREER UNE OPPORTUNITE

export async function createOpp(opp: OppInput): Promise<Opp> {
  const { data, error } = await supabase
    .from("opps")
    .insert({
      ...opp,
      publie: opp.publie ?? false,
    })
    .select()
    .single();

  if (error) {
    console.error("Erreur lors de la création de l'opportunité :", error);
    throw error;
  }

  return data as Opp;
}

// MODIFIER UNE OPPORTUNITE

export async function updateOpp(
  id: string,
  updates: Partial<OppInput>,
): Promise<Opp> {
  const { data, error } = await supabase
    .from("opps")
    .update(updates)
    .eq("id", id)
    .select()
    .single();

  if (error) {
    console.error("Erreur lors de la modification de l'opportunité :", error);
    throw error;
  }

  return data as Opp;
}

// PUBLIER / DEPUBLIER

export async function toggleOppPublished(
  id: string,
  published: boolean,
): Promise<Opp> {
  return updateOpp(id, { publie: published });
}

// SUPPRIMER UNE OPPORTUNITE

export async function deleteOpp(id: string): Promise<void> {
  const { error } = await supabase.from("opps").delete().eq("id", id);

  if (error) {
    console.error("Erreur lors de la suppression de l'opportunité :", error);
    throw error;
  }
}

export function getOppImageUrl(fileName: string): string {
  const { data } = supabase.storage.from("oppImage").getPublicUrl(fileName);

  return data.publicUrl;
}

export interface OppCoverUpload {
  path: string;
  url: string;
}

export async function uploadOppCover(file: File): Promise<OppCoverUpload> {
  const extensionByType: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/gif": "gif",
  };

  const extension = extensionByType[file.type];

  if (!extension) {
    throw new Error("Format d'image non pris en charge.");
  }

  // Nom unique pour éviter les conflits entre fichiers
  const fileName = `opp-cover-${crypto.randomUUID()}.${extension}`;

  // Tous les fichiers sont placés dans covers/
  const path = `covers/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from("oppImage")
    .upload(path, file, {
      cacheControl: "3600",
      contentType: file.type,
      upsert: false,
    });

  if (uploadError) {
    console.error("Erreur lors de l'upload de la couverture :", uploadError);
    throw uploadError;
  }

  return {
    path,
    url: getOppImageUrl(path),
  };
}

export async function removeOppCover(path: string): Promise<void> {
  const { error } = await supabase.storage.from("oppImage").remove([path]);

  if (error) {
    console.error("Erreur lors du nettoyage de l'cover de couverture :", error);
    throw error;
  }
}
