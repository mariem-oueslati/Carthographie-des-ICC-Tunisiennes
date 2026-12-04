import { buildQueryVariants } from "../lib/variantesAdresse";

export interface NominatimLocation {
  latitude: number;
  longitude: number;
  displayName: string;
  address: Record<string, string>;
  osmType: string;
  osmId: number;
  category: string;
  type: string;
  addressType: string;
}

export type GeolocationPrecision =
  | "exact_address"
  | "approximate_locality";

export function getGeolocationPrecision(
  location: NominatimLocation,
): GeolocationPrecision {
  const hasStreetAddress = Boolean(
    location.address.house_number &&
      (location.address.road ||
        location.address.pedestrian ||
        location.address.residential),
  );

  return hasStreetAddress ? "exact_address" : "approximate_locality";
}

interface NominatimResponse {
  lat: string;
  lon: string;
  display_name: string;
  address?: Record<string, string>;
  osm_type: string;
  osm_id: number;
  category?: string;
  type?: string;
  addresstype?: string;
}

export class NominatimRateLimitError extends Error {
  constructor() {
    super("Nominatim a limité les requêtes. Réessayez plus tard.");
    this.name = "NominatimRateLimitError";
  }
}

const REQUEST_INTERVAL_MS = 1100;

const cachedLocations = new Map<string, Promise<NominatimLocation[]>>();

let requestQueue: Promise<void> = Promise.resolve();
let lastRequestStartedAt = 0;

const wait = (milliseconds: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, milliseconds));

function queueRequest<T>(request: () => Promise<T>): Promise<T> {
  const result = requestQueue.then(async () => {
    const delay = Math.max(
      0,
      REQUEST_INTERVAL_MS - (Date.now() - lastRequestStartedAt),
    );

    if (delay > 0) await wait(delay);

    lastRequestStartedAt = Date.now();
    return request();
  });

  requestQueue = result.then(
    () => undefined,
    () => undefined,
  );

  return result;
}

/**
 * Searches for several possible Tunisian locations.
 * Use for submitted searches or queued background geocoding, never per keystroke.
 */
export function searchAddresses(
  address: string,
  limit = 10,
): Promise<NominatimLocation[]> {
  const cleanAddress = address.trim().replace(/\s+/g, " ");

  if (!cleanAddress) {
    return Promise.resolve([]);
  }

  const safeLimit = Math.min(40, Math.max(1, Math.floor(limit)));
  const cacheKey = `${cleanAddress.toLocaleLowerCase("fr")}|${safeLimit}`;

  const cached = cachedLocations.get(cacheKey);
  if (cached) return cached;

  const url = new URL("https://nominatim.openstreetmap.org/search");

  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("limit", String(safeLimit));
  url.searchParams.set("addressdetails", "1");
  url.searchParams.set("countrycodes", "tn");
  url.searchParams.set("accept-language", "fr,ar;q=0.9");

  const query = /tunisie|tunisia/i.test(cleanAddress)
    ? cleanAddress
    : `${cleanAddress}, Tunisie`;

  url.searchParams.set("q", query);

  const request = queueRequest(async () => {
    const response = await fetch(url.toString(), {
      headers: {
        Accept: "application/json",
      },
      referrerPolicy: "strict-origin-when-cross-origin",
    });

    if (response.status === 429) {
      throw new NominatimRateLimitError();
    }

    if (!response.ok) {
      throw new Error(`Erreur Nominatim : HTTP ${response.status}.`);
    }

    const results = (await response.json()) as NominatimResponse[];

    return results
      .map((result): NominatimLocation | null => {
        const latitude = Number(result.lat);
        const longitude = Number(result.lon);

        if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
          return null;
        }

        return {
          latitude,
          longitude,
          displayName: result.display_name,
          address: result.address ?? {},
          osmType: result.osm_type,
          osmId: result.osm_id,
          category: result.category ?? "",
          type: result.type ?? "",
          addressType: result.addresstype ?? "",
        };
      })
      .filter((result): result is NominatimLocation => result !== null);
  });

  cachedLocations.set(cacheKey, request);

  void request.catch(() => {
    cachedLocations.delete(cacheKey);
  });

  return request;
}

export async function geocodeAddress(
  address: string,
): Promise<NominatimLocation | null> {
  for (const variant of buildQueryVariants(address)) {
    const results = await searchAddresses(variant, 1);
    if (results[0]) return results[0];
  }

  return null;
}
