// import React, { useState, useEffect, useMemo, useCallback } from "react";
// import type { EconomicOverview, EconomicFilterParams } from "../models/types";
// import { EconomicService } from "../services/economicService";
// import { useApp } from "../context/AppContext";
// import { secteur_icc, GOVERNORATES } from "../models/constants";
// import { EChartWrapper } from "./EChartWrapper";
// import {
//   TrendingUp,
//   Briefcase,
//   Users,
//   ShieldCheck,
//   AlertTriangle,
//   RefreshCw,
//   Filter,
//   PieChart,
//   BarChart3,
//   HelpCircle,
//   Lock,
//   ArrowRight,
//   Info,
// } from "lucide-react";

// interface   Props {
//   onNavigateTosecteur_iccs?: () => void;
//   onNavigateToReports?: () => void;
// }

// export const   : React.FC<
//     Props
// > = ({ onNavigateTosecteur_iccs, onNavigateToReports }) => {
//   const [data, setData] = useState<EconomicOverview | null>(null);
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);

//   // Filters
//   const [yearFilter, setYearFilter] = useState<string>("all");
//   const [secteur_iccFilter, setsecteur_iccFilter] = useState<string>("all");
//   const [governorateFilter, setGovernorateFilter] = useState<string>("all");

//   const { adminJwtToken, setAdminJwtToken, clearAdminJwtToken } = useApp();
//   const [jwtInput, setJwtInput] = useState<string>("");
//   const [showAdminInput, setShowAdminInput] = useState<boolean>(false);
//   const [authFeedback, setAuthFeedback] = useState<string | null>(null);

//   const isAdminMode = Boolean(
//     adminJwtToken && data?.metadata?.confidentialityBypassed,
//   );

//   const fetchOverview = useCallback(async () => {
//     setLoading(true);
//     setError(null);
//     try {
//       const filters: EconomicFilterParams = {};
//       if (yearFilter !== "all") filters.year = Number(yearFilter);
//       if (secteur_iccFilter !== "all") filters.secteur_icc = secteur_iccFilter;
//       if (governorateFilter !== "all") filters.  = governorateFilter;

//       const activeToken = adminJwtToken ? adminJwtToken : undefined;
//       const overview = await EconomicService.getOverview(filters, activeToken);
//       setData(overview);

//       if (activeToken && !overview.metadata?.confidentialityBypassed) {
//         clearAdminJwtToken();
//         setAuthFeedback(
//           "Jeton JWT invalide, expiré ou dépourvu du rôle administrateur. Retour en mode public (k=5).",
//         );
//       } else if (activeToken && overview.metadata?.confidentialityBypassed) {
//         setAuthFeedback(null);
//       }
//     } catch (err: unknown) {
//       const message =
//         err instanceof Error
//           ? err.message
//           : "Données économiques temporairement indisponibles.";
//       console.warn("Impossible de charger la vue économique:", message);
//       setError(message);
//     } finally {
//       setLoading(false);
//     }
//   }, [
//     yearFilter,
//     secteur_iccFilter,
//     governorateFilter,
//     adminJwtToken,
//     clearAdminJwtToken,
//   ]);

//   useEffect(() => {
//     fetchOverview();
//   }, [fetchOverview]);

//   const handleApplyAdminJwt = (token: string) => {
//     const clean = token.trim();
//     setAuthFeedback(null);
//     if (clean) {
//       setAdminJwtToken(clean);
//     } else {
//       clearAdminJwtToken();
//     }
//     setJwtInput("");
//     setShowAdminInput(false);
//   };

//   const handleResetFilters = () => {
//     setYearFilter("all");
//     setsecteur_iccFilter("all");
//     setGovernorateFilter("all");
//   };

//   const hasActiveFilters =
//     yearFilter !== "all" ||
//     secteur_iccFilter !== "all" ||
//     governorateFilter !== "all";

//   // Format monetary amounts in TND
//   const formatTnd = (val: number | null | undefined): string => {
//     if (val === null || val === undefined) return "—";
//     return new Intl.NumberFormat("fr-TN", {
//       style: "currency",
//       currency: "TND",
//       maximumFractionDigits: 0,
//     }).format(val);
//   };

//   // Funnel comparison chart: Sollicité -> Annoncé -> Accordé -> Contracté -> Décaissé Net
//   const funnelChartOption = useMemo(() => {
//     if (!data || !data.totals) return null;
//     const totals = data.totals;

//     if (totals.isMasked) {
//       return null;
//     }

//     const categories = [
//       "Sollicité (Candidatures)",
//       "Annoncé (Bailleurs)",
//       "Accordé (Comités)",
//       "Contracté (Plafond)",
//       "Décaissé Net (Trésorerie)",
//     ];

//     const values = [
//       totals.requestedAmountTnd || 0,
//       totals.announcedAmountTnd || 0,
//       totals.awardedAmountTnd || 0,
//       totals.contractedAmountTnd || 0,
//       totals.netDisbursedTnd || 0,
//     ];

//     const colors = ["#910033", "#5539b2", "#4db27b", "#a27391", "#8576bd"];

//     return {
//       backgroundColor: "transparent",
//       tooltip: {
//         trigger: "axis",
//         axisPointer: { type: "shadow" },
//         formatter: (params: unknown) => {
//           const item = params[0];
//           const val = item.value;
//           const formatted = new Intl.NumberFormat("fr-TN", {
//             style: "currency",
//             currency: "TND",
//           }).format(val);
//           return `<div style="font-size:12px; font-weight:700;">${item.name}</div><div style="color:#38bdf8; font-weight:600;">${formatted}</div>`;
//         },
//       },
//       grid: {
//         left: "3%",
//         right: "4%",
//         bottom: "8%",
//         top: "12%",
//         containLabel: true,
//       },
//       xAxis: {
//         type: "category",
//         data: categories,
//         axisLine: { lineStyle: { color: "#d7d1da" } },
//         axisLabel: {
//           color: "#3f3945",
//           fontSize: 10,
//           interval: 0,
//           rotate: 15,
//         },
//       },
//       yAxis: {
//         type: "value",
//         axisLine: { lineStyle: { color: "#d7d1da" } },
//         splitLine: { lineStyle: { color: "#e7e3e9" } },
//         axisLabel: {
//           color: "#655d69",
//           fontSize: 10,
//           formatter: (v: number) => `${Math.round(v / 1000)}k TND`,
//         },
//       },
//       series: [
//         {
//           name: "Volume TND",
//           type: "bar",
//           data: values.map((v, i) => ({
//             value: v,
//             itemStyle: { color: colors[i], borderRadius: [4, 4, 0, 0] },
//           })),
//           barWidth: "45%",
//         },
//       ],
//     };
//   }, [data]);

//   return (
//     <div className="bg-slate-900 border border-slate-700/80 rounded-2xl p-6 shadow-xl space-y-6">
//       {/* Header and Controls */}
//       <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-5">
//         <div>
//           <h2 className="text-xl font-black text-white mt-1 flex items-center gap-2">
//             <TrendingUp className="w-5 h-5 text-primary" />
//             Vue Économique Nationale & Financements des ICC
//           </h2>
//           <p className="text-xs text-slate-400 mt-0.5">
//             Indicateurs macro-financiers consolidés, décaissements certifiés et
//             respect du seuil de confidentialité $k=5$.
//           </p>
//         </div>

//         {/* Admin and Refresh Controls */}
//         <div className="flex items-center gap-2 flex-wrap">
//           {isAdminMode ? (
//             <div className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-950/60 border border-accent/50 rounded-lg text-xs text-emerald-300">
//               <ShieldCheck className="w-4 h-4 text-accent" />
//               <span className="font-semibold">
//                 Vue Administrateur (Démasquée)
//               </span>
//               <button
//                 onClick={() => handleApplyAdminJwt("")}
//                 className="ml-1 text-[11px] text-accent hover:text-white underline"
//               >
//                 Quitter
//               </button>
//             </div>
//           ) : (
//             <button
//               onClick={() => setShowAdminInput(!showAdminInput)}
//               className="px-3 py-1.5 bg-slate-800 hover:bg-slate-750 border border-slate-700 rounded-lg text-xs text-slate-300 font-medium flex items-center gap-1.5 transition-colors"
//             >
//               <Lock className="w-3.5 h-3.5 text-slate-400" />
//               Accès Administrateur
//             </button>
//           )}

//           <button
//             onClick={fetchOverview}
//             disabled={loading}
//             className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg text-slate-300 transition-colors"
//             title="Rafraîchir les données économiques"
//           >
//             <RefreshCw
//               className={`w-4 h-4 ${loading ? "animate-spin text-primary" : ""}`}
//             />
//           </button>
//         </div>
//       </div>

//       {/* Admin JWT Prompt Popup / Bar */}
//       {showAdminInput && (
//         <div className="p-3.5 bg-slate-850 border border-slate-700 rounded-xl flex flex-wrap items-center gap-3 text-xs">
//           <Info className="w-4 h-4 text-primary shrink-0" />
//           <span className="text-slate-300">
//             Entrez votre jeton de session JWT Supabase administrateur pour lever
//             le seuil de confidentialité (mémoire volatile uniquement) :
//           </span>
//           <input
//             type="password"
//             placeholder="Collez votre jeton JWT Supabase (Bearer eyJhbGci...)"
//             value={jwtInput}
//             onChange={(e) => setJwtInput(e.target.value)}
//             id="admin-jwt-input"
//             className="px-3 py-1.5 bg-slate-900 border border-slate-700 rounded text-slate-100 text-xs focus:outline-none focus:border-primary w-72 font-mono placeholder:font-sans"
//           />
//           <button
//             onClick={() => handleApplyAdminJwt(jwtInput)}
//             disabled={!jwtInput.trim()}
//             className="px-3 py-1.5 bg-primary hover:bg-primary disabled:bg-slate-700 text-white font-semibold rounded"
//           >
//             Appliquer
//           </button>
//           <button
//             onClick={() => {
//               setJwtInput("");
//               setShowAdminInput(false);
//             }}
//             className="px-2.5 py-1.5 text-slate-400 hover:text-white"
//           >
//             Annuler
//           </button>
//         </div>
//       )}

//       {authFeedback && (
//         <div className="p-3 bg-amber-950/40 border border-amber-600/40 rounded-xl text-xs text-amber-200 flex items-center justify-between gap-2">
//           <span>{authFeedback}</span>
//           <button
//             onClick={() => setAuthFeedback(null)}
//             className="text-[11px] underline text-amber-300 hover:text-white"
//           >
//             Fermer
//           </button>
//         </div>
//       )}

//       {/* Filter Bar */}
//       <div className="bg-slate-850 p-4 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
//         <div className="flex flex-wrap items-center gap-3">
//           <div className="flex items-center gap-1.5 text-slate-400 font-semibold">
//             <Filter className="w-3.5 h-3.5 text-primary" />
//             Filtres :
//           </div>

//           {/* Year Filter */}
//           <select
//             value={yearFilter}
//             onChange={(e) => setYearFilter(e.target.value)}
//             className="bg-slate-900 border border-slate-700 text-slate-200 rounded px-2.5 py-1.5 focus:border-primary focus:outline-none"
//           >
//             <option value="all">Toutes les années</option>
//             <option value="2026">Exercice 2026</option>
//             <option value="2025">Exercice 2025</option>
//             <option value="2024">Exercice 2024</option>
//             <option value="2023">Exercice 2023</option>
//           </select>

//           {/* secteur_icc Filter */}
//           <select
//             value={secteur_iccFilter}
//             onChange={(e) => setsecteur_iccFilter(e.target.value)}
//             className="bg-slate-900 border border-slate-700 text-slate-200 rounded px-2.5 py-1.5 focus:border-primary focus:outline-none max-w-50"
//           >
//             <option value="all">Toutes les filières ICC</option>
//             {secteur_icc.map((s) => (
//               <option key={s.name} value={s.name}>
//                 {s.name}
//               </option>
//             ))}
//           </select>

//           {/*   Filter */}
//           <select
//             value={governorateFilter}
//             onChange={(e) => setGovernorateFilter(e.target.value)}
//             className="bg-slate-900 border border-slate-700 text-slate-200 rounded px-2.5 py-1.5 focus:border-primary focus:outline-none"
//           >
//             <option value="all">Tous les gouvernorats</option>
//             {GOVERNORATES.map((g) => (
//               <option key={g.name} value={g.name}>
//                 {g.name}
//               </option>
//             ))}
//           </select>

//           {hasActiveFilters && (
//             <button
//               onClick={handleResetFilters}
//               className="text-primary hover:text-primary underline font-medium ml-1"
//             >
//               Réinitialiser
//             </button>
//           )}
//         </div>

//         {data && (
//           <div className="text-[11px] text-slate-400 flex items-center gap-2">
//             <span>
//               Seuil de confidentialité :{" "}
//               <b className="text-slate-200">k = {data.kAnonymityThreshold}</b>
//             </span>
//             <span>•</span>
//             <span>
//               Calculé le :{" "}
//               {data.metadata.calculatedAt
//                 ? new Date(data.metadata.calculatedAt).toLocaleTimeString(
//                     "fr-FR",
//                   )
//                 : "—"}
//             </span>
//           </div>
//         )}
//       </div>

//       {/* Loading State */}
//       {loading && !data && (
//         <div className="py-12 flex flex-col items-center justify-center text-slate-400 space-y-3">
//           <RefreshCw className="w-8 h-8 animate-spin text-primary" />
//           <p className="text-xs">
//             Chargement et agrégation des indicateurs économiques...
//           </p>
//         </div>
//       )}

//       {/* Error State */}
//       {error && !loading && (
//         <div className="p-4 rounded-xl text-xs text-amber-200 flex items-start gap-3">
//           <AlertTriangle className="w-5 h-5 text-primary shrink-0 mt-0.5" />
//           <div>
//             <div className="font-bold text-primary">
//               Indicateurs économiques non accessibles :
//             </div>
//             <div className="text-slate-300 mt-1">{error}</div>
//             <div className="text-[11px] text-slate-400 mt-2">
//               Le sous-système d'Economic Intelligence nécessite une instance
//               PostgreSQL active pour calculer les agrégats financiers certifiés
//               et appliquer le k-anonymat.
//             </div>
//           </div>
//         </div>
//       )}

//       {/* Data Content */}
//       {data && (
//         <>
//           {/* Informational notice if migration 003 tables are not yet deployed on Supabase */}
//           {data.metadata?.schemaPending && (
//             <div className="p-4 bg-slate-800/70 border border-slate-700 rounded-xl text-xs text-slate-200 flex items-start gap-3">
//               <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
//               <div>
//                 <div className="font-bold text-white">
//                   Module Economic Intelligence en attente de déploiement SQL
//                   (Migration 003)
//                 </div>
//                 <p className="mt-1 text-slate-300">
//                   {data.metadata.schemaNotice ||
//                     "Les tables économiques (acteur_economic_records, funding_allocations, funding_disbursements) ne sont pas encore créées sur l'instance Supabase."}{" "}
//                   Aucune convention ni bilan financier n&apos;est encore
//                   enregistré.
//                 </p>
//               </div>
//             </div>
//           )}

//           {/* Strict k=5 confidentiality alert if totals masked */}
//           {data.totals.isMasked && !data.metadata?.schemaPending && (
//             <div className="p-4 bg-indigo-950/40 border border-secondary/40 rounded-xl text-xs text-indigo-200 flex items-start gap-3">
//               <ShieldCheck className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
//               <div>
//                 <div className="font-bold text-white flex items-center gap-1.5">
//                   Seuil de Confidentialité k=5 Actif sur cette Sélection
//                 </div>
//                 <p className="mt-1 text-slate-300">
//                   Cette sélection regroupe strictement moins de 5 acteurs
//                   distincts (
//                   <b className="text-white">
//                     {data.totals.distinctBeneficiariesCount} bénéficiaire(s)
//                   </b>
//                   ). Conformément à la charte d'intégrité de l'observatoire ICC
//                   et aux règles de non-réidentification, les volumes monétaires
//                   globaux sont masqués pour la consultation publique.
//                 </p>
//                 <div className="mt-2 text-[11px] text-slate-400 flex items-center gap-2">
//                   <span>
//                     Motif :{" "}
//                     <code className="bg-slate-900 px-1 py-0.5 rounded text-amber-300">
//                       SEUIL_CONFIDENTIALITE_K5
//                     </code>
//                   </span>
//                   <span>•</span>
//                   <span>
//                     Seul un administrateur nominatif authentifié peut consulter
//                     les détails non masqués.
//                   </span>
//                 </div>
//               </div>
//             </div>
//           )}

//           {/* 8 Primary Macro KPI Cards */}
//           <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
//             {/* KPI 1 : Sollicité */}
//             <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 shadow">
//               <div className="flex items-center justify-between text-slate-400 text-xs">
//                 <span>1. Sollicité</span>
//                 <span title="Montants demandés lors des candidatures">
//                   <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
//                 </span>
//               </div>
//               <div className="text-lg font-black text-slate-200 mt-1">
//                 {data.totals.isMasked ? (
//                   <span className="text-amber-400 text-sm font-semibold">
//                     [Masqué k&lt;5]
//                   </span>
//                 ) : (
//                   formatTnd(data.totals.requestedAmountTnd)
//                 )}
//               </div>
//               <div className="text-[10px] text-slate-400 mt-1">
//                 Candidatures portées
//               </div>
//             </div>

//             {/* KPI 2 : Annoncé */}
//             <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 shadow">
//               <div className="flex items-center justify-between text-slate-400 text-xs">
//                 <span>2. Annoncé</span>
//                 <span title="Montants publics communiqués par les bailleurs">
//                   <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
//                 </span>
//               </div>
//               <div className="text-lg font-black text-secondary mt-1">
//                 {data.totals.isMasked ? (
//                   <span className="text-amber-400 text-sm font-semibold">
//                     [Masqué k&lt;5]
//                   </span>
//                 ) : (
//                   formatTnd(data.totals.announcedAmountTnd)
//                 )}
//               </div>
//               <div className="text-[10px] text-slate-400 mt-1">
//                 Engagements publics
//               </div>
//             </div>

//             {/* KPI 3 : Accordé */}
//             <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 shadow">
//               <div className="flex items-center justify-between text-slate-400 text-xs">
//                 <span>3. Accordé</span>
//                 <span title="Décisions d'octroi par comités de sélection">
//                   <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
//                 </span>
//               </div>
//               <div className="text-lg font-black text-primary mt-1">
//                 {data.totals.isMasked ? (
//                   <span className="text-amber-400 text-sm font-semibold">
//                     [Masqué k&lt;5]
//                   </span>
//                 ) : (
//                   formatTnd(data.totals.awardedAmountTnd)
//                 )}
//               </div>
//               <div className="text-[10px] text-slate-400 mt-1">
//                 Sélections validées
//               </div>
//             </div>

//             {/* KPI 4 : Contracté (Plafond) */}
//             <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 shadow ring-1 ring-accent/30">
//               <div className="flex items-center justify-between text-slate-300 text-xs font-semibold">
//                 <span className="text-accent">4. Contracté</span>
//                 <span title="Plafond contractuel juridiquement scellé">
//                   <HelpCircle className="w-3.5 h-3.5 text-accent" />
//                 </span>
//               </div>
//               <div className="text-lg font-black text-emerald-300 mt-1">
//                 {data.totals.isMasked ? (
//                   <span className="text-amber-400 text-sm font-semibold">
//                     [Masqué k&lt;5]
//                   </span>
//                 ) : (
//                   formatTnd(data.totals.contractedAmountTnd)
//                 )}
//               </div>
//               <div className="text-[10px] text-accent/80 mt-1">
//                 Plafond juridique engagé
//               </div>
//             </div>

//             {/* KPI 5 : Décaissements Nets */}
//             <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 shadow ring-1 ring-cyan-500/30">
//               <div className="flex items-center justify-between text-slate-300 text-xs font-semibold">
//                 <span className="text-secondary">5. Décaissé Net</span>
//                 <span title="Trésorerie effective versée (moins remboursements)">
//                   <HelpCircle className="w-3.5 h-3.5 text-secondary" />
//                 </span>
//               </div>
//               <div className="text-lg font-black text-secondary mt-1">
//                 {data.totals.isMasked ? (
//                   <span className="text-amber-400 text-sm font-semibold">
//                     [Masqué k&lt;5]
//                   </span>
//                 ) : (
//                   formatTnd(data.totals.netDisbursedTnd)
//                 )}
//               </div>
//               <div className="text-[10px] text-secondary/80 mt-1">
//                 Grand livre des paiements
//               </div>
//             </div>

//             {/* KPI 6 : Taux d'exécution */}
//             <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 shadow">
//               <div className="flex items-center justify-between text-slate-400 text-xs">
//                 <span>Taux d'Exécution</span>
//                 <TrendingUp className="w-3.5 h-3.5 text-primary" />
//               </div>
//               <div className="text-lg font-black text-white mt-1">
//                 {data.totals.isMasked ? (
//                   <span className="text-amber-400 text-sm font-semibold">
//                     [Masqué k&lt;5]
//                   </span>
//                 ) : data.totals.globalExecutionRatePct !== null ? (
//                   `${data.totals.globalExecutionRatePct} %`
//                 ) : (
//                   "N/A"
//                 )}
//               </div>
//               <div className="text-[10px] text-slate-400 mt-1">
//                 Décaissé / Contracté
//               </div>
//             </div>

//             {/* KPI 7 : Bénéficiaires distincts */}
//             <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 shadow">
//               <div className="flex items-center justify-between text-slate-400 text-xs">
//                 <span>Bénéficiaires</span>
//                 <Users className="w-3.5 h-3.5 text-indigo-400" />
//               </div>
//               <div className="text-lg font-black text-indigo-300 mt-1">
//                 {data.totals.distinctBeneficiariesCount}
//               </div>
//               <div className="text-[10px] text-slate-400 mt-1">
//                 {data.totals.allocationsCount} convention(s)
//               </div>
//             </div>

//             {/* KPI 8 : Emplois Déclarés */}
//             <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 shadow">
//               <div className="flex items-center justify-between text-slate-400 text-xs">
//                 <span>Emplois Déclarés</span>
//                 <Briefcase className="w-3.5 h-3.5 text-amber-400" />
//               </div>
//               <div className="text-lg font-black text-amber-300 mt-1">
//                 {data.totals.isMasked ? (
//                   <span className="text-amber-400 text-sm font-semibold">
//                     [Masqué]
//                   </span>
//                 ) : (
//                   `${data.totals.totalPermanentEmployees || 0} CDI / Perm.`
//                 )}
//               </div>
//               <div className="text-[10px] text-slate-400 mt-1">
//                 {data.totals.totalTemporaryEmployees || 0} saisonniers •{" "}
//                 {data.totals.totalDeclaredFte || 0} ETP
//               </div>
//             </div>
//           </div>

//           {/* Graphique de conversion des financements (Funnel) */}
//           {funnelChartOption && (
//             <div className="bg-slate-850 border border-slate-800 rounded-xl p-4">
//               <div className="flex items-center justify-between mb-2">
//                 <div>
//                   <h4 className="text-xs font-bold text-white uppercase tracking-wider">
//                     Tunnel de Conversion des Financements (Sollicité ➔ Décaissé)
//                   </h4>
//                   <p className="text-[11px] text-slate-400">
//                     Cohérence des étapes financières d'après les conventions
//                     certifiées
//                   </p>
//                 </div>
//                 <span className="text-[11px] text-primary font-medium">
//                   Valeurs en Dinars Tunisiens (TND)
//                 </span>
//               </div>
//               <EChartWrapper
//                 option={funnelChartOption}
//                 style={{ height: "240px" }}
//               />
//             </div>
//           )}

//           {/* Top 3 secteur_iccs & Territorial Highlights Mini-table */}
//           <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
//             {/* secteur_icc Highlights */}
//             <div className="bg-slate-850 border border-slate-800 rounded-xl p-4">
//               <div className="flex items-center justify-between mb-3">
//                 <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
//                   <PieChart className="w-4 h-4 text-primary" />
//                   Financements par Filière ICC
//                 </h4>
//                 {onNavigateTosecteur_iccs && (
//                   <button
//                     onClick={onNavigateTosecteur_iccs}
//                     className="text-[11px] text-primary hover:text-primary flex items-center gap-1"
//                   >
//                     Voir l'analyse complète <ArrowRight className="w-3 h-3" />
//                   </button>
//                 )}
//               </div>

//               <div className="space-y-2 text-xs">
//                 {data.bysecteur_icc.length === 0 ? (
//                   <div className="p-3 rounded bg-slate-900/40 border border-slate-800/80 text-slate-400 text-[11px]">
//                     Aucune convention enregistrée par filière pour la sélection
//                     active.
//                   </div>
//                 ) : (
//                   data.bysecteur_icc.slice(0, 5).map((sec) => (
//                     <div
//                       key={sec.secteur_icc}
//                       className="flex items-center justify-between p-2 rounded bg-slate-900/60 border border-slate-800"
//                     >
//                       <div className="space-y-0.5">
//                         <div className="font-semibold text-slate-200">
//                           {sec.secteur_icc}
//                         </div>
//                         <div className="text-[11px] text-slate-400">
//                           {sec.distinctBeneficiariesCount} bénéficiaire(s) •{" "}
//                           {sec.allocationsCount} convention(s)
//                         </div>
//                       </div>

//                       <div className="text-right">
//                         {sec.isMasked ? (
//                           <span className="text-[11px] text-amber-400 font-mono bg-amber-950/50 px-1.5 py-0.5 rounded border border-amber-800/40">
//                             Masqué (k &lt; 5)
//                           </span>
//                         ) : (
//                           <>
//                             <div className="font-mono font-bold text-white">
//                               {formatTnd(sec.contractedAmountTnd)}
//                             </div>
//                             <div className="text-[10px] text-accent">
//                               Décaissé : {formatTnd(sec.netDisbursedTnd)} (
//                               {sec.executionRatePct !== null &&
//                               sec.executionRatePct !== undefined
//                                 ? `${sec.executionRatePct}%`
//                                 : "N/A"}
//                               )
//                             </div>
//                           </>
//                         )}
//                       </div>
//                     </div>
//                   ))
//                 )}
//               </div>
//             </div>

//             {/* Territory Highlights */}
//             <div className="bg-slate-850 border border-slate-800 rounded-xl p-4">
//               <div className="flex items-center justify-between mb-3">
//                 <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
//                   <BarChart3 className="w-4 h-4 text-primary" />
//                   Financements par Gouvernorat
//                 </h4>
//                 {onNavigateToReports && (
//                   <button
//                     onClick={onNavigateToReports}
//                     className="text-[11px] text-primary hover:text-primary flex items-center gap-1"
//                   >
//                     Bilan complet des rapports{" "}
//                     <ArrowRight className="w-3 h-3" />
//                   </button>
//                 )}
//               </div>

//               <div className="space-y-2 text-xs">
//                 {data.byTerritory.length === 0 ? (
//                   <div className="p-3 rounded bg-slate-900/40 border border-slate-800/80 text-slate-400 text-[11px]">
//                     Aucune convention enregistrée par gouvernorat pour la
//                     sélection active.
//                   </div>
//                 ) : (
//                   data.byTerritory.slice(0, 5).map((ter) => (
//                     <div
//                       key={ter. }
//                       className="flex items-center justify-between p-2 rounded bg-slate-900/60 border border-slate-800"
//                     >
//                       <div className="space-y-0.5">

//                         <div className="text-[11px] text-slate-400">
//                           {ter.distinctBeneficiariesCount} bénéficiaire(s)
//                         </div>
//                       </div>

//                       <div className="text-right">
//                         {ter.isMasked ? (
//                           <span className="text-[11px] text-amber-400 font-mono bg-amber-950/50 px-1.5 py-0.5 rounded border border-amber-800/40">
//                             Masqué (k &lt; 5)
//                           </span>
//                         ) : (
//                           <>
//                             <div className="font-mono font-bold text-white">
//                               {formatTnd(ter.contractedAmountTnd)}
//                             </div>
//                             <div className="text-[10px] text-secondary">
//                               Décaissé : {formatTnd(ter.netDisbursedTnd)}
//                             </div>
//                           </>
//                         )}
//                       </div>
//                     </div>
//                   ))
//                 )}
//               </div>
//             </div>
//           </div>
//         </>
//       )}
//     </div>
//   );
// };
