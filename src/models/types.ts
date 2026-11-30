import type { HostedIccActeur } from "../services/iccService";

export type ValidationStatus =
  | "En attente"
  | "Validé"
  | "Rejeté"
  | "Non renseigné";

export type icc = HostedIccActeur;

export interface Infrastructure {
  id: string;
  [key: string]: unknown;
}

export interface ProjectEvent {
  id: string;
  [key: string]: unknown;
}

export interface FundingMechanism {
  id: string;
  [key: string]: unknown;
}

export interface WebSource {
  id: string;
  [key: string]: unknown;
}

export interface EcosystemNews {
  id: string;
  [key: string]: unknown;
}

export interface QualityIssue {
  id: string;
  acteurId?: string;
  message: string;
  severity?: "low" | "medium" | "high";
}

export interface DuplicateCandidatePair {
  pairKey: string;
  primaryActeurId: string;
  candidateActeurId: string;
  similarity?: number;
}

export interface BackendHealthStatus {
  status: string;
  serverTime: string;
  environment: string;
  supabase: {
    configured: boolean;
    status: string;
    message?: string;
  };
  version: string;
}

export interface CentralSyncStatus {
  mode: "local" | "central";
  isSupabaseConfigured: boolean;
  isConnected: boolean;
  localActeurCount: number;
  centralActeurCount: number;
  lastCheckTimestamp?: string;
  lastError?: string;
}

export interface MigrationReport {
  acteurCount: number;
  importedCount?: number;
  skippedCount?: number;
  errors?: string[];
}
