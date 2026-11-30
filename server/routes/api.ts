import { timingSafeEqual } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { Router, type Request, type Response } from "express";
import { backfillNominatimCoordinates } from "../geocoding/nominatimBackfill";

export const apiRouter = Router();

function getSupabaseServerConfig() {
  const url =
    process.env.SUPABASE_URL?.trim() ||
    process.env.VITE_SUPABASE_URL?.trim();
  const publishableKey =
    process.env.SUPABASE_PUBLISHABLE_KEY?.trim() ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

  if (!url || !publishableKey) return null;
  return { url, publishableKey };
}

function isAuthorized(request: Request): boolean {
  const configuredKey = (
    process.env.ICC_ADMIN_KEY ||
    process.env.ADMIN_API_KEY ||
    ""
  ).trim();
  if (!configuredKey) return false;

  const authorization = request.get("authorization");
  const providedKey =
    request.get("x-admin-key") ??
    (authorization?.startsWith("Bearer ")
      ? authorization.slice("Bearer ".length).trim()
      : "");
  if (!providedKey) return false;

  const expected = Buffer.from(configuredKey, "utf8");
  const actual = Buffer.from(providedKey, "utf8");
  return (
    expected.length === actual.length && timingSafeEqual(expected, actual)
  );
}

function createSupabaseClient(url: string, key: string) {
  return createClient(url, key, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

apiRouter.get("/health", async (_request: Request, response: Response) => {
  const config = getSupabaseServerConfig();
  if (!config) {
    return response.status(503).json({
      status: "error",
      supabase: "not_configured",
    });
  }

  try {
    const client = createSupabaseClient(
      config.url,
      config.publishableKey,
    );
    const { error } = await client.from("icc").select("id", { head: true }).limit(1);
    if (error) {
      return response.status(503).json({
        status: "error",
        supabase: "connection_error",
        message: error.message,
      });
    }

    return response.json({
      status: "ok",
      serverTime: new Date().toISOString(),
      supabase: "connected",
    });
  } catch (error) {
    return response.status(503).json({
      status: "error",
      supabase: "connection_error",
      message:
        error instanceof Error ? error.message : "Erreur Supabase inconnue.",
    });
  }
});

apiRouter.post(
  "/acteurs/geocode-backfill",
  async (request: Request, response: Response) => {
    if (!isAuthorized(request)) {
      const adminKeyConfigured = Boolean(
        process.env.ICC_ADMIN_KEY || process.env.ADMIN_API_KEY,
      );
      return response.status(adminKeyConfigured ? 401 : 503).json({
        error: adminKeyConfigured ? "UNAUTHORIZED" : "ADMIN_AUTH_NOT_CONFIGURED",
        message: adminKeyConfigured
          ? "Clé d'administration invalide ou absente."
          : "Configurez ICC_ADMIN_KEY côté serveur avant d'utiliser le géocodage API.",
      });
    }

    const config = getSupabaseServerConfig();
    if (!config) {
      return response.status(503).json({
        error: "SUPABASE_NOT_CONFIGURED",
        message:
          "Configurez SUPABASE_URL et SUPABASE_PUBLISHABLE_KEY côté serveur.",
      });
    }

    const requestedLimit =
      request.body?.limit === undefined ? 50 : Number(request.body.limit);
    if (
      !Number.isInteger(requestedLimit) ||
      requestedLimit < 1 ||
      requestedLimit > 100
    ) {
      return response.status(400).json({
        error: "INVALID_GEOCODING_LIMIT",
        message: "La limite doit être un entier entre 1 et 100 adresses.",
      });
    }
    if (
      request.body?.retryNotFound !== undefined &&
      typeof request.body.retryNotFound !== "boolean"
    ) {
      return response.status(400).json({
        error: "INVALID_RETRY_OPTION",
        message: "retryNotFound doit être un booléen.",
      });
    }

    const contact = process.env.NOMINATIM_CONTACT?.trim();
    if (
      contact &&
      !/^(?:[^@\s]+@[^@\s]+\.[^@\s]+|https?:\/\/\S+)$/i.test(contact)
    ) {
      return response.status(500).json({
        error: "INVALID_NOMINATIM_CONTACT",
        message:
          "NOMINATIM_CONTACT doit être une adresse e-mail ou une URL valide.",
      });
    }

    try {
      const result = await backfillNominatimCoordinates(
        createSupabaseClient(config.url, config.publishableKey),
        {
          limit: requestedLimit,
          retryNotFound: request.body?.retryNotFound ?? false,
          userAgent: contact
            ? `WAO-ICC-Geocoder/1.0 (${contact})`
            : "WAO-ICC-Geocoder/1.0",
        },
      );
      return response.status(result.errors > 0 ? 207 : 200).json({
        success: result.errors === 0,
        data: result,
      });
    } catch (error) {
      console.error("[API /acteurs/geocode-backfill] Error:", error);
      return response.status(500).json({
        error: "GEOCODING_BACKFILL_FAILED",
        message:
          error instanceof Error ? error.message : "Erreur de géocodage inconnue.",
      });
    }
  },
);
