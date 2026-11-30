import type { SupabaseClient } from "@supabase/supabase-js";
import { buildQueryVariants } from "../../src/lib/variantesAdresse";

export interface GeocodingBackfillResult {
  processed: number;
  exact: number;
  approximate: number;
  not_found: number;
  errors: number;
  failures: Array<{ id: string | number; name: string; reason: string }>;
}

interface IccAddressRow {
  id: string | number;
  nom_officiel: string | null;
  adresse: string | null;
  geo_precision: string | null;
}

interface NominatimHit {
  lat: string;
  lon: string;
  address?: Record<string, string>;
}

type GeocodePrecision = "exact_address" | "approximate_locality" | "not_found";

const requestIntervalMs = 1100;
const maximumLimit = 100;
let lastRequestStartedAt = 0;
let requestQueue: Promise<void> = Promise.resolve();

const sleep = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

function queueNominatimRequest<T>(request: () => Promise<T>): Promise<T> {
  const result = requestQueue.then(async () => {
    const delay = Math.max(
      0,
      requestIntervalMs - (Date.now() - lastRequestStartedAt),
    );
    if (delay > 0) await sleep(delay);
    lastRequestStartedAt = Date.now();
    return request();
  });

  requestQueue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

async function nominatimSearch(
  query: string,
  userAgent: string,
  attempt = 0,
): Promise<NominatimHit | null> {
  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.search = new URLSearchParams({
    format: "jsonv2",
    limit: "1",
    addressdetails: "1",
    countrycodes: "tn",
    "accept-language": "fr",
    q: /tunisie|tunisia/i.test(query) ? query : `${query}, Tunisie`,
  }).toString();

  const response = await queueNominatimRequest(() =>
    fetch(url, {
      headers: {
        Accept: "application/json",
        "User-Agent": userAgent,
      },
      signal: AbortSignal.timeout(15_000),
    }),
  );

  if (response.status === 429 || response.status >= 500) {
    if (attempt >= 3) {
      throw new Error(
        `Nominatim a répondu HTTP ${response.status} après 4 tentatives.`,
      );
    }

    const retryAfter = Number(response.headers.get("Retry-After"));
    const delay =
      response.status === 429
        ? Number.isFinite(retryAfter) && retryAfter > 0
          ? retryAfter * 1000
          : 60_000
        : 1000 * 2 ** attempt;
    await sleep(delay);
    return nominatimSearch(query, userAgent, attempt + 1);
  }

  if (!response.ok) {
    throw new Error(`Nominatim a répondu HTTP ${response.status}.`);
  }

  const results = (await response.json()) as NominatimHit[];
  return results[0] ?? null;
}

function precisionForHit(
  hit: NominatimHit,
  queryIndex: number,
): GeocodePrecision {
  const hasStreetAddress = Boolean(
    hit.address?.house_number &&
    (hit.address.road || hit.address.pedestrian || hit.address.residential),
  );

  return queryIndex === 0 && hasStreetAddress
    ? "exact_address"
    : "approximate_locality";
}

export async function backfillNominatimCoordinates(
  supabase: SupabaseClient,
  options: {
    limit: number;
    retryNotFound?: boolean;
    userAgent: string;
  },
): Promise<GeocodingBackfillResult> {
  const { limit, retryNotFound = false, userAgent } = options;
  if (!Number.isInteger(limit) || limit < 1 || limit > maximumLimit) {
    throw new Error(
      `La limite doit être un entier entre 1 et ${maximumLimit}.`,
    );
  }
  if (!userAgent.trim()) {
    throw new Error("Un User-Agent Nominatim identifiable est obligatoire.");
  }

  let query = supabase
    .from("icc")
    .select("id, nom_officiel, adresse, geo_precision")
    .or("latitude.is.null,longitude.is.null")
    .not("adresse", "is", null)
    .neq("adresse", "")
    .order("id")
    .limit(limit);

  if (!retryNotFound) {
    query = query.or("geo_precision.is.null,geo_precision.neq.not_found");
  }

  const { data, error } = await query;
  if (error) {
    throw new Error(`Lecture des adresses ICC impossible: ${error.message}`);
  }

  const rows = ((data ?? []) as IccAddressRow[]).filter(
    (row) => retryNotFound || row.geo_precision !== "not_found",
  );
  const result: GeocodingBackfillResult = {
    processed: 0,
    exact: 0,
    approximate: 0,
    not_found: 0,
    errors: 0,
    failures: [],
  };

  for (const row of rows) {
    if (!row.adresse?.trim()) continue;

    let update: {
      latitude: number | null;
      longitude: number | null;
      geo_precision: GeocodePrecision;
    } = {
      latitude: null,
      longitude: null,
      geo_precision: "not_found",
    };

    try {
      const variants = buildQueryVariants(row.adresse ?? "");
      for (const [queryIndex, variant] of variants.entries()) {
        const hit = await nominatimSearch(variant, userAgent);
        if (!hit) continue;

        const latitude = Number(hit.lat);
        const longitude = Number(hit.lon);
        if (
          !Number.isFinite(latitude) ||
          latitude < 30 ||
          latitude > 38 ||
          !Number.isFinite(longitude) ||
          longitude < 7 ||
          longitude > 12
        ) {
          throw new Error(
            "Nominatim a renvoyé des coordonnées hors des limites de la Tunisie.",
          );
        }

        update = {
          latitude,
          longitude,
          geo_precision: precisionForHit(hit, queryIndex),
        };
        break;
      }

      const { data: updatedRows, error: updateError } = await supabase
        .from("icc")
        .update(update)
        .eq("id", row.id)
        .not("adresse", "is", null)
        .neq("adresse", "")
        .or("latitude.is.null,longitude.is.null")
        .select("id");

      if (updateError) {
        throw new Error(`Écriture Supabase refusée: ${updateError.message}`);
      }
      if (!updatedRows?.length) {
        throw new Error(
          "Supabase n'a modifié aucune ligne. Vérifiez les permissions RLS anonymes et l'identifiant.",
        );
      }

      result.processed += 1;
      if (update.geo_precision === "exact_address") result.exact += 1;
      else if (update.geo_precision === "approximate_locality") {
        result.approximate += 1;
      } else {
        result.not_found += 1;
      }
    } catch (error) {
      result.errors += 1;
      result.failures.push({
        id: row.id,
        name: row.nom_officiel ?? "Acteur sans nom",
        reason:
          error instanceof Error
            ? error.message
            : "Erreur inconnue de géocodage.",
      });
    }
  }

  return result;
}
