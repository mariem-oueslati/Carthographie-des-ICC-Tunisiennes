import { supabase } from "../lib/supabase";

export interface QueryOptions {
  select?: string;
  orderBy?: string;
  ascending?: boolean;
  limit?: number;
  offset?: number;
}

export interface HostedIccActeur {
  id: string | number;
  nom_officiel: string | null;
  accronyme: string | null;
  type_acteur: string | null;
  nature_juridique: string | null;
  date_creation: string | null;
  produit_service: string | null;
  taille: string | null;
  secteur_icc: string | null;
  modele_eco: string | null;
  cible: string | null;
  perimetre_marche: string | null;
  email: string | null;
  num: string | null;
  adresse: string | null;
  sources: string | null;
  latitude?: number | null;
  longitude?: number | null;
  geo_precision?: string | null;
  validation_status?: string | null;
  location?: string | null;
}

export interface IccGeolocationUpdate {
  latitude: number | null;
  longitude: number | null;
  geo_precision: "exact_address" | "approximate_locality" | "not_found";
}

export const ICC_ACTOR_COLUMNS = {
  id: "id",
  nom_officiel: "nom_officiel",
  accronyme: "accronyme",
  type_acteur: "type_acteur",
  nature_juridique: "nature_juridique",
  date_creation: "date_creation",
  produit_service: "produit_service",
  taille: "taille",
  secteur_icc: "secteur_icc",
  modele_eco: "modele_eco",
  cible: "cible",
  perimetre_marche: "perimetre_marche",
  email: "email",
  num: "num",
  adresse: "adresse",
  sources: "sources",
  latitude: "latitude",
  longitude: "longitude",
  geo_precision: "geo_precision",
  location: "location",
} as const;

const ICC_ACTOR_SELECT = [
  ICC_ACTOR_COLUMNS.id,
  ICC_ACTOR_COLUMNS.nom_officiel,
  ICC_ACTOR_COLUMNS.accronyme,
  ICC_ACTOR_COLUMNS.type_acteur,
  ICC_ACTOR_COLUMNS.nature_juridique,
  ICC_ACTOR_COLUMNS.date_creation,
  ICC_ACTOR_COLUMNS.produit_service,
  ICC_ACTOR_COLUMNS.taille,
  ICC_ACTOR_COLUMNS.secteur_icc,
  ICC_ACTOR_COLUMNS.modele_eco,
  ICC_ACTOR_COLUMNS.cible,
  ICC_ACTOR_COLUMNS.perimetre_marche,
  ICC_ACTOR_COLUMNS.email,
  ICC_ACTOR_COLUMNS.num,
  ICC_ACTOR_COLUMNS.adresse,
  ICC_ACTOR_COLUMNS.sources,
  ICC_ACTOR_COLUMNS.latitude,
  ICC_ACTOR_COLUMNS.longitude,
  ICC_ACTOR_COLUMNS.geo_precision,
  ICC_ACTOR_COLUMNS.location,
].join(",");

export interface Filter {
  column: string;
  value: string | number | boolean | null;
}

export const crudService = {
  async getAll<T>(table: string, options: QueryOptions = {}): Promise<T[]> {
    let query = supabase.from(table).select(options.select ?? "*");

    if (options.orderBy) {
      query = query.order(options.orderBy, {
        ascending: options.ascending ?? true,
      });
    }

    if (options.limit && options.offset !== undefined) {
      query = query.range(options.offset, options.offset + options.limit - 1);
    } else if (options.limit) {
      query = query.limit(options.limit);
    }

    const { data, error } = await query;

    if (error) {
      console.error(`Error fetching ${table}:`, error);
      throw error;
    }

    return (data ?? []) as T[];
  },

  async getById<T>(
    table: string,
    id: string | number,
    idColumn = "id",
  ): Promise<T> {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .eq(idColumn, id)
      .single();

    if (error) {
      console.error(`Error fetching record from ${table}:`, error);
      throw error;
    }

    return data as T;
  },

  async getByColumn<T>(
    table: string,
    column: string,
    value: string | number | boolean,
  ): Promise<T[]> {
    const { data, error } = await supabase
      .from(table)
      .select("*")
      .eq(column, value);

    if (error) {
      console.error(`Error filtering ${table}:`, error);
      throw error;
    }

    return (data ?? []) as T[];
  },

  async create<T>(table: string, record: Record<string, unknown>): Promise<T> {
    const { data, error } = await supabase
      .from(table)
      .insert(record)
      .select()
      .single();

    if (error) {
      console.error(`Error inserting into ${table}:`, error);
      throw error;
    }

    return data as T;
  },

  async createMany<T>(
    table: string,
    records: Record<string, unknown>[],
  ): Promise<T[]> {
    const { data, error } = await supabase.from(table).insert(records).select();

    if (error) {
      console.error(`Error inserting records into ${table}:`, error);
      throw error;
    }

    return (data ?? []) as T[];
  },

  async update<T>(
    table: string,
    id: string | number,
    updates: Record<string, unknown>,
    idColumn = "id",
  ): Promise<T> {
    const { data, error } = await supabase
      .from(table)
      .update(updates)
      .eq(idColumn, id)
      .select()
      .single();

    if (error) {
      console.error(`Error updating ${table}:`, error);
      throw error;
    }

    return data as T;
  },

  async updateByColumn<T>(
    table: string,
    column: string,
    value: string | number | boolean,
    updates: Record<string, unknown>,
  ): Promise<T[]> {
    const { data, error } = await supabase
      .from(table)
      .update(updates)
      .eq(column, value)
      .select();

    if (error) {
      console.error(`Error updating records in ${table}:`, error);
      throw error;
    }

    return (data ?? []) as T[];
  },

  async remove(
    table: string,
    id: string | number,
    idColumn = "id",
  ): Promise<void> {
    const { error } = await supabase.from(table).delete().eq(idColumn, id);

    if (error) {
      console.error(`Error deleting from ${table}:`, error);
      throw error;
    }
  },

  async removeByColumn(
    table: string,
    column: string,
    value: string | number | boolean,
  ): Promise<void> {
    const { error } = await supabase.from(table).delete().eq(column, value);

    if (error) {
      console.error(`Error deleting records from ${table}:`, error);
      throw error;
    }
  },

  async upsert<T>(
    table: string,
    record: Record<string, unknown>,
    conflictColumn = "id",
  ): Promise<T> {
    const { data, error } = await supabase
      .from(table)
      .upsert(record, {
        onConflict: conflictColumn,
      })
      .select()
      .single();

    if (error) {
      console.error(`Error upserting into ${table}:`, error);
      throw error;
    }

    return data as T;
  },
};

export const iccService = {
  async checkConnection(): Promise<void> {
    const { error } = await supabase
      .from("icc")
      .select(ICC_ACTOR_COLUMNS.id, { head: true })
      .limit(1);

    if (error) {
      console.error("Error checking hosted ICC connection:", error);
      throw error;
    }
  },

  async getAllActeurs(): Promise<HostedIccActeur[]> {
    const pageSize = 1000;
    const acteurs: HostedIccActeur[] = [];
    let offset = 0;

    while (true) {
      const page = await crudService.getAll<HostedIccActeur>("icc", {
        select: ICC_ACTOR_SELECT,
        orderBy: "nom_officiel",
        limit: pageSize,
        offset,
      });
      acteurs.push(...page);
      if (page.length < pageSize) return acteurs;
      offset += pageSize;
    }
  },

  async createActeur(
    acteur: Omit<HostedIccActeur, "id">,
  ): Promise<HostedIccActeur> {
    return crudService.create<HostedIccActeur>("icc", acteur);
  },

  async createActeurs(
    acteurs: Omit<HostedIccActeur, "id">[],
  ): Promise<HostedIccActeur[]> {
    return crudService.createMany<HostedIccActeur>("icc", acteurs);
  },

  async updateActeur(
    id: string | number,
    updates: Partial<Omit<HostedIccActeur, "id">>,
  ): Promise<HostedIccActeur> {
    return crudService.update<HostedIccActeur>("icc", id, updates);
  },

  async updateGeolocation(
    id: string | number,
    geolocation: IccGeolocationUpdate,
    options: { expectedAddress?: string; allowOverwrite?: boolean } = {},
  ): Promise<IccGeolocationUpdate> {
    const { latitude, longitude, geo_precision } = geolocation;
    const isNotFound = geo_precision === "not_found";
    const validCoordinates =
      latitude !== null &&
      longitude !== null &&
      Number.isFinite(latitude) &&
      latitude >= 30 &&
      latitude <= 38 &&
      Number.isFinite(longitude) &&
      longitude >= 7 &&
      longitude <= 12;

    if (
      (isNotFound && (latitude !== null || longitude !== null)) ||
      (!isNotFound && !validCoordinates)
    ) {
      throw new Error("Les coordonnées de géolocalisation sont invalides.");
    }

    let query = supabase
      .from("icc")
      .update({ latitude, longitude, geo_precision })
      .eq("id", id)
      .not("adresse", "is", null)
      .neq("adresse", "");

    if (options.expectedAddress !== undefined) {
      query = query.eq("adresse", options.expectedAddress);
    }
    if (!options.allowOverwrite) {
      query = query.or("latitude.is.null,longitude.is.null");
    }

    const { data, error } = await query
      .select("id,latitude,longitude,geo_precision")
      .maybeSingle();

    if (error) {
      console.error(`Error updating geolocation for ICC actor ${id}:`, error);
      throw new Error(
        `Échec de l'enregistrement de la géolocalisation: ${error.message}`,
      );
    }
    if (!data) {
      throw new Error(
        "Aucune ligne géolocalisable n'a été mise à jour. Vérifiez l'adresse, les coordonnées actuelles et la politique RLS Supabase.",
      );
    }

    return {
      latitude: data.latitude,
      longitude: data.longitude,
      geo_precision: data.geo_precision,
    };
  },

  async deleteActeur(id: string | number): Promise<void> {
    return crudService.remove("icc", id);
  },
};
