import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import { backfillNominatimCoordinates } from "../server/geocoding/nominatimBackfill";

const args = process.argv.slice(2);
const limitArg = args.find((arg) => !arg.startsWith("--"));
const limit = limitArg === undefined ? 50 : Number(limitArg);
const retryNotFound = args.includes("--retry-not-found");

function createSupabasePublishableClient() {
  const supabaseUrl =
    process.env.SUPABASE_URL?.trim() ||
    process.env.VITE_SUPABASE_URL?.trim();
  const publishableKey =
    process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!supabaseUrl) {
    throw new Error(
      "Définissez SUPABASE_URL (ou VITE_SUPABASE_URL) dans .env.",
    );
  }
  if (!publishableKey) {
    throw new Error(
      "Définissez SUPABASE_PUBLISHABLE_KEY (ou VITE_SUPABASE_PUBLISHABLE_KEY) dans .env.",
    );
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(supabaseUrl);
  } catch {
    throw new Error("SUPABASE_URL doit être une URL valide.");
  }
  if (parsedUrl.protocol !== "https:" && parsedUrl.protocol !== "http:") {
    throw new Error("SUPABASE_URL doit utiliser HTTP ou HTTPS.");
  }

  return createClient(supabaseUrl, publishableKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

async function main() {
  const supabase = createSupabasePublishableClient();
  const contact = process.env.NOMINATIM_CONTACT?.trim();
  if (
    contact &&
    !/^(?:[^@\s]+@[^@\s]+\.[^@\s]+|https?:\/\/\S+)$/i.test(contact)
  ) {
    throw new Error(
      "NOMINATIM_CONTACT doit être une adresse e-mail ou une URL de contact valide.",
    );
  }

  const result = await backfillNominatimCoordinates(supabase, {
    limit,
    retryNotFound,
    userAgent: contact
      ? `WAO-ICC-Geocoder/1.0 (${contact})`
      : "WAO-ICC-Geocoder/1.0",
  });

  for (const failure of result.failures) {
    console.error(
      `Échec id=${failure.id} (${failure.name}) : ${failure.reason}`,
    );
  }
  console.log(JSON.stringify(result, null, 2));
  if (result.errors > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(
    "Échec du géocodage :",
    error instanceof Error ? error.message : error,
  );
  process.exitCode = 1;
});
