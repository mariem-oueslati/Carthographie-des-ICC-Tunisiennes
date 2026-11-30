import * as XLSX from "xlsx";
import {
  ICC_ACTOR_COLUMNS,
  type HostedIccActeur,
} from "../services/iccService";

type EconomicAmountRow = {
  isMasked: boolean;
  maskingReason?: string;
  distinctBeneficiariesCount: number;
  allocationsCount: number;
  awardedAmountTnd: number | null;
  contractedAmountTnd: number | null;
  netDisbursedTnd: number | null;
  executionRatePct: number | null;
};

type EconomicOverview = {
  totals: EconomicAmountRow & {
    globalExecutionRatePct: number | null;
    totalDeclaredFte?: number | null;
  };
  bysecteur_icc: Array<
    EconomicAmountRow & {
      secteur_icc: string;
      declaredFte: number | null;
    }
  >;
  byTerritory: Array<EconomicAmountRow & { governorate: string }>;
  byMechanism: Array<EconomicAmountRow & { mechanismName: string }>;
};

const ICC_EXPORT_FIELDS = [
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
] as const satisfies readonly (keyof HostedIccActeur)[];

function escapeCsvValue(value: unknown): string {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

export function exportActeursToCSV(
  acteurs: readonly Partial<HostedIccActeur>[],
  filename = "icc_acteurs_tunisie.csv",
) {
  const headers = [...ICC_EXPORT_FIELDS];
  const rows = acteurs.map((acteur) =>
    ICC_EXPORT_FIELDS.map((column) => escapeCsvValue(acteur[column])),
  );

  const csvContent =
    "\uFEFF" +
    [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportActeursToExcel(
  acteurs: readonly Partial<HostedIccActeur>[],
  filename = "icc_acteurs_tunisie.xlsx",
) {
  const worksheet = XLSX.utils.aoa_to_sheet([
    [...ICC_EXPORT_FIELDS],
    ...acteurs.map((acteur) =>
      ICC_EXPORT_FIELDS.map((column) => acteur[column] ?? ""),
    ),
  ]);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Acteurs ICC Tunisie");
  XLSX.writeFile(workbook, filename);
}

export function downloadJsonFile(content: string, filename: string) {
  const blob = new Blob([content], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportEconomicOverviewToCSV(
  overview: EconomicOverview,
  filename = "bilan_economique_icc.csv",
) {
  const headers = [
    "Dimension d'analyse",
    "Entité / Secteur / Territoire",
    "Bénéficiaires Distincts (Nombre Exact)",
    "Conventions (Nombre Exact)",
    "Montant Accordé (TND)",
    "Montant Contracté (TND)",
    "Montant Décaissé Net (TND)",
    "Taux d'Exécution (%)",
    "Emplois ETP Déclarés",
    "Statut Confidentialité (k=5)",
  ];

  const rows: (string | number)[][] = [];

  // Totaux consolidés
  const t = overview.totals;
  rows.push([
    "TOTAL NATIONAL CONSOLIDÉ",
    "Ensemble des Filières ICC",
    t.distinctBeneficiariesCount,
    t.allocationsCount,
    t.isMasked ? "[CONFIDENTIEL_K5]" : (t.awardedAmountTnd ?? "N/A"),
    t.isMasked ? "[CONFIDENTIEL_K5]" : (t.contractedAmountTnd ?? "N/A"),
    t.isMasked ? "[CONFIDENTIEL_K5]" : (t.netDisbursedTnd ?? "N/A"),
    t.isMasked
      ? "[CONFIDENTIEL_K5]"
      : t.globalExecutionRatePct !== null
        ? `${t.globalExecutionRatePct}%`
        : "N/A",
    t.isMasked ? "[CONFIDENTIEL_K5]" : (t.totalDeclaredFte ?? "N/A"),
    t.isMasked ? "SECRET_STATISTIQUE_K5" : "PUBLIC",
  ]);

  // Décomposition par filière
  for (const s of overview.bysecteur_icc || []) {
    rows.push([
      "FILIÈRE ICC",
      `"${(s.secteur_icc || "").replace(/"/g, '""')}"`,
      s.distinctBeneficiariesCount,
      s.allocationsCount,
      s.isMasked ? "[CONFIDENTIEL_K5]" : (s.awardedAmountTnd ?? "N/A"),
      s.isMasked ? "[CONFIDENTIEL_K5]" : (s.contractedAmountTnd ?? "N/A"),
      s.isMasked ? "[CONFIDENTIEL_K5]" : (s.netDisbursedTnd ?? "N/A"),
      s.isMasked
        ? "[CONFIDENTIEL_K5]"
        : s.executionRatePct !== null
          ? `${s.executionRatePct}%`
          : "N/A",
      s.isMasked ? "[CONFIDENTIEL_K5]" : (s.declaredFte ?? "N/A"),
      s.isMasked ? s.maskingReason || "SECRET_STATISTIQUE_K5" : "PUBLIC",
    ]);
  }

  // Décomposition par gouvernorat
  for (const ter of overview.byTerritory || []) {
    rows.push([
      "GOUVERNORAT",
      `"${(ter.governorate || "").replace(/"/g, '""')}"`,
      ter.distinctBeneficiariesCount,
      ter.allocationsCount,
      ter.isMasked ? "[CONFIDENTIEL_K5]" : (ter.awardedAmountTnd ?? "N/A"),
      ter.isMasked ? "[CONFIDENTIEL_K5]" : (ter.contractedAmountTnd ?? "N/A"),
      ter.isMasked ? "[CONFIDENTIEL_K5]" : (ter.netDisbursedTnd ?? "N/A"),
      ter.isMasked
        ? "[CONFIDENTIEL_K5]"
        : ter.executionRatePct !== null
          ? `${ter.executionRatePct}%`
          : "N/A",
      "N/A",
      ter.isMasked ? ter.maskingReason || "SECRET_STATISTIQUE_K5" : "PUBLIC",
    ]);
  }

  const csvContent =
    "\uFEFF" +
    [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Exporte la vue d'ensemble économique au format Excel multi-onglets avec secret statistique k=5.
 */
export function exportEconomicOverviewToExcel(
  overview: EconomicOverview,
  filename = "bilan_economique_icc.xlsx",
) {
  const workbook = XLSX.utils.book_new();

  // Onglet 1 : Filières ICC
  const secteur_iccData = (overview.bysecteur_icc || []).map((s) => ({
    "Filière Culturelle & Créative": s.secteur_icc,
    "Bénéficiaires Distincts": s.distinctBeneficiariesCount,
    "Conventions Rattachées": s.allocationsCount,
    "Montant Accordé (TND)": s.isMasked
      ? "[CONFIDENTIEL_K5]"
      : s.awardedAmountTnd,
    "Montant Contracté (TND)": s.isMasked
      ? "[CONFIDENTIEL_K5]"
      : s.contractedAmountTnd,
    "Montant Décaissé Net (TND)": s.isMasked
      ? "[CONFIDENTIEL_K5]"
      : s.netDisbursedTnd,
    "Taux d'Exécution (%)": s.isMasked
      ? "[CONFIDENTIEL_K5]"
      : s.executionRatePct !== null
        ? `${s.executionRatePct}%`
        : "N/A",
    "Emplois ETP Déclarés": s.isMasked
      ? "[CONFIDENTIEL_K5]"
      : (s.declaredFte ?? "N/A"),
    "Statut Confidentialité": s.isMasked
      ? s.maskingReason || "SECRET_STATISTIQUE_K5"
      : "PUBLIC",
  }));
  const wssecteur_iccs = XLSX.utils.json_to_sheet(secteur_iccData);
  XLSX.utils.book_append_sheet(workbook, wssecteur_iccs, "Filières ICC");

  // Onglet 2 : Gouvernorats
  const territoryData = (overview.byTerritory || []).map((t) => ({
    Gouvernorat: t.governorate,
    "Bénéficiaires Distincts": t.distinctBeneficiariesCount,
    Conventions: t.allocationsCount,
    "Montant Accordé (TND)": t.isMasked
      ? "[CONFIDENTIEL_K5]"
      : t.awardedAmountTnd,
    "Montant Contracté (TND)": t.isMasked
      ? "[CONFIDENTIEL_K5]"
      : t.contractedAmountTnd,
    "Montant Décaissé Net (TND)": t.isMasked
      ? "[CONFIDENTIEL_K5]"
      : t.netDisbursedTnd,
    "Taux d'Exécution (%)": t.isMasked
      ? "[CONFIDENTIEL_K5]"
      : t.executionRatePct !== null
        ? `${t.executionRatePct}%`
        : "N/A",
    "Statut Confidentialité": t.isMasked
      ? t.maskingReason || "SECRET_STATISTIQUE_K5"
      : "PUBLIC",
  }));
  const wsTerritories = XLSX.utils.json_to_sheet(territoryData);
  XLSX.utils.book_append_sheet(workbook, wsTerritories, "Territoires");

  // Onglet 3 : Mécanismes
  const mechanismData = (overview.byMechanism || []).map((m) => ({
    "Mécanisme / Programme": m.mechanismName,
    "Bénéficiaires Distincts": m.distinctBeneficiariesCount ?? "N/A",
    Conventions: m.allocationsCount,
    "Montant Accordé (TND)": m.isMasked
      ? "[CONFIDENTIEL_K5]"
      : m.awardedAmountTnd,
    "Montant Contracté (TND)": m.isMasked
      ? "[CONFIDENTIEL_K5]"
      : m.contractedAmountTnd,
    "Montant Décaissé Net (TND)": m.isMasked
      ? "[CONFIDENTIEL_K5]"
      : m.netDisbursedTnd,
    "Taux d'Exécution (%)": m.isMasked
      ? "[CONFIDENTIEL_K5]"
      : m.executionRatePct !== null
        ? `${m.executionRatePct}%`
        : "N/A",
    "Statut Confidentialité": m.isMasked
      ? m.maskingReason || "SECRET_STATISTIQUE_K5"
      : "PUBLIC",
  }));
  const wsMechanisms = XLSX.utils.json_to_sheet(mechanismData);
  XLSX.utils.book_append_sheet(workbook, wsMechanisms, "Mécanismes");

  XLSX.writeFile(workbook, filename);
}
