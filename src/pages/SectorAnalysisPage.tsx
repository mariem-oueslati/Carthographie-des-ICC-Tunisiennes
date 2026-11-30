// import React, { useState, useMemo } from "react";
// import { useApp } from "../context/AppContext";
// import { EChartWrapper } from "../components/EChartWrapper";
// import { Layers, Eye } from "lucide-react";
// import { secteur_iccEconomicAnalysis } from "../components/secteur_iccEconomicAnalysis";

// export const secteur_iccAnalysisPage: React.FC = () => {
//   const { filteredActeurs, setSelectedActeurForDetail } = useApp();
//   const [selectedsecteur_iccName, setSelectedsecteur_iccName] = useState<secteur_icc>(
//     "Arts visuels & Plastiques",
//   );

//   const selectedsecteur_iccMeta = secteur_icc.find(
//     (s) => s.name === selectedsecteur_iccName,
//   );

//   // secteur_icc acteurs
//   const secteur_iccActeurs = useMemo(() => {
//     return filteredActeurs.filter((a) => a.secteur_icc === selectedsecteur_iccName);
//   }, [filteredActeurs, selectedsecteur_iccName]);

//   // secteur_icc Stats
//   const secteur_iccStats = useMemo(() => {
//     const total = secteur_iccActeurs.length;
//     const validated = secteur_iccActeurs.filter(
//       (a) => a.validationStatus === "Validé",
//     ).length;
//     const privateCount = secteur_iccActeurs.filter(
//       (a) =>
//         a.type_acteur === "Entreprise privée (SARL, SUARL, SA)" ||
//         a.type_acteur === "Start-up ICC / Tech créative",
//     ).length;
//     const nonProfitCount = secteur_iccActeurs.filter(
//       (a) =>
//         a.type_acteur === "Association culturelle / ONG" ||
//         a.type_acteur === "Collectif d'artistes / Tiers-lieu",
//     ).length;
//     const publicCount = secteur_iccActeurs.filter(
//       (a) => a.type_acteur === "Établissement public / Ministère / Centre",
//     ).length;

//     // Gov counts
//     const govCounts: Record<string, number> = {};

//     const topGovernorates = Object.entries(govCounts)
//       .map(([name, count]) => ({ name, count }))
//       .sort((a, b) => b.count - a.count);

//     return {
//       total,
//       validated,
//       privateCount,
//       nonProfitCount,
//       publicCount,
//       topGovernorates,
//     };
//   }, [secteur_iccActeurs]);

//   // Chart 1: secteur_icc Governorates Bar
//   const govChartOption = useMemo(() => {
//     const sorted = secteur_iccStats.topGovernorates.slice(0, 8);
//     return {
//       backgroundColor: "transparent",
//       tooltip: { trigger: "item" },
//       grid: {
//         left: "3%",
//         right: "4%",
//         bottom: "10%",
//         top: "10%",
//         containLabel: true,
//       },
//       xAxis: {
//         type: "category",
//         data: sorted.map((s) => s.name),
//         axisLine: { lineStyle: { color: "#d7d1da" } },
//         axisLabel: { color: "#3f3945", fontSize: 11 },
//       },
//       yAxis: {
//         type: "value",
//         splitLine: { lineStyle: { color: "#e7e3e9" } },
//         axisLabel: { color: "#655d69" },
//       },
//       series: [
//         {
//           type: "bar",
//           data: sorted.map((s) => s.count),
//           itemStyle: {
//             color: selectedsecteur_iccMeta?.color || "#0d9488",
//             borderRadius: [4, 4, 0, 0],
//           },
//         },
//       ],
//     };
//   }, [secteur_iccStats, selectedsecteur_iccMeta]);

//   // Chart 2: Business Models breakdown
//   const bmChartOption = useMemo(() => {
//     const counts: Record<string, number> = {};
//     secteur_iccActeurs.forEach((a) => {
//       const bm = a.modele_eco || "Non spécifié";
//       counts[bm] = (counts[bm] || 0) + 1;
//     });

//     const data = Object.entries(counts).map(([name, value]) => ({
//       name,
//       value,
//     }));

//     return {
//       backgroundColor: "transparent",
//       tooltip: { trigger: "item", formatter: "{b}: {c} ({d}%)" },
//       legend: {
//         orient: "vertical",
//         right: "0%",
//         top: "middle",
//         textStyle: { color: "#3f3945", fontSize: 10 },
//       },
//       series: [
//         {
//           type: "pie",
//           radius: ["40%", "70%"],
//           center: ["35%", "50%"],
//           data,
//           itemStyle: {
//             borderRadius: 6,
//             borderColor: "#ffffff",
//             borderWidth: 2,
//           },
//           label: { show: false },
//         },
//       ],
//     };
//   }, [secteur_iccActeurs]);

//   // Cross-secteur_icc comparative summary table
//   const allsecteur_iccsSummary = useMemo(() => {
//     return secteur_icc.map((sec) => {
//       const acteursInSec = filteredActeurs.filter(
//         (a) => a.secteur_icc === sec.name,
//       );
//       const govMap: Record<string, number> = {};

//       const topGov = Object.entries(govMap).sort((a, b) => b[1] - a[1])[0];

//       return {
//         name: sec.name,
//         color: sec.color,
//         count: acteursInSec.length,
//         topGovernorate: topGov ? `${topGov[0]} (${topGov[1]})` : "—",
//         share:
//           filteredActeurs.length > 0
//             ? ((acteursInSec.length / filteredActeurs.length) * 100).toFixed(1)
//             : "0",
//       };
//     }).sort((a, b) => b.count - a.count);
//   }, [filteredActeurs]);

//   return (
//     <div className="p-6 max-w-7xl mx-auto space-y-6">
//       {/* Header */}
//       <div>
//         <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
//           <Layers className="w-6 h-6 text-secondary" />
//           Analyse secteur_iccielle Approfondie des ICC
//         </h1>
//         <p className="text-slate-400 text-xs mt-1">
//           Étude transversale des 10 filières culturelles et créatives
//           tunisiennes et dynamiques économiques.
//         </p>
//       </div>

//       {/* secteur_icc Pill Selector */}
//       <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
//         {secteur_icc.map((sec) => {
//           const isSelected = sec.name === selectedsecteur_iccName;
//           const count = filteredActeurs.filter(
//             (a) => a.secteur_icc === sec.name,
//           ).length;
//           return (
//             <button
//               key={sec.name}
//               onClick={() => setSelectedsecteur_iccName(sec.name)}
//               className={`px-3.5 py-2 rounded-xl text-xs font-bold shrink-0 transition-all flex items-center gap-2 border ${
//                 isSelected
//                   ? "bg-slate-800 text-white border-primary shadow-md"
//                   : "bg-slate-900/60 text-slate-400 border-slate-800 hover:border-slate-700 hover:text-slate-200"
//               }`}
//             >
//               <span
//                 className="w-2.5 h-2.5 rounded-full"
//                 style={{ backgroundColor: sec.color }}
//               />
//               <span>{sec.name.split(",")[0]}</span>
//               <span className="px-1.5 py-0.5 rounded-full bg-slate-950 text-[10px] text-primary font-mono">
//                 {count}
//               </span>
//             </button>
//           );
//         })}
//       </div>

//       {/* Selected secteur_icc Focus Banner */}
//       <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-xl relative overflow-hidden">
//         <div
//           className="absolute -right-10 -bottom-10 w-48 h-48 rounded-full opacity-10 pointer-events-none"
//           style={{ backgroundColor: selectedsecteur_iccMeta?.color }}
//         />
//         <div className="space-y-2">
//           <div className="flex items-center gap-2">
//             <span
//               className="w-3 h-3 rounded-full"
//               style={{ backgroundColor: selectedsecteur_iccMeta?.color }}
//             />
//             <h2 className="text-xl font-bold text-white">
//               {selectedsecteur_iccMeta?.name}
//             </h2>
//           </div>
//           <p className="text-xs text-slate-300 max-w-3xl leading-relaxed">
//             {selectedsecteur_iccMeta?.description}
//           </p>
//         </div>

//         {/* Mini stats */}
//         <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-6">
//           <div className="bg-slate-900/90 p-3.5 rounded-xl border border-slate-700">
//             <div className="text-xs text-slate-400 font-semibold uppercase">
//               Acteurs Recensés
//             </div>
//             <div className="text-2xl font-black text-white mt-1">
//               {secteur_iccStats.total}
//             </div>
//             <div className="text-[11px] text-primary mt-0.5">
//               {secteur_iccStats.validated} validés
//             </div>
//           </div>

//           <div className="bg-slate-900/90 p-3.5 rounded-xl border border-slate-700">
//             <div className="text-xs text-slate-400 font-semibold uppercase">
//               Entreprises & Startups
//             </div>
//             <div className="text-2xl font-black text-white mt-1">
//               {secteur_iccStats.privateCount}
//             </div>
//             <div className="text-[11px] text-slate-400 mt-0.5">
//               Secteur privé marchand
//             </div>
//           </div>

//           <div className="bg-slate-900/90 p-3.5 rounded-xl border border-slate-700">
//             <div className="text-xs text-slate-400 font-semibold uppercase">
//               Associations & Tiers-lieux
//             </div>
//             <div className="text-2xl font-black text-white mt-1">
//               {secteur_iccStats.nonProfitCount}
//             </div>
//             <div className="text-[11px] text-slate-400 mt-0.5">
//               Société civile & collectifs
//             </div>
//           </div>

//           <div className="bg-slate-900/90 p-3.5 rounded-xl border border-slate-700">
//             <div className="text-xs text-slate-400 font-semibold uppercase">
//               Établissements Publics
//             </div>
//             <div className="text-2xl font-black text-white mt-1">
//               {secteur_iccStats.publicCount}
//             </div>
//             <div className="text-[11px] text-slate-400 mt-0.5">
//               Sous tutelle étatique
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* Charts Row */}
//       <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//         <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 shadow-lg">
//           <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2">
//             Implantation géographique du secteur
//           </h3>
//           <EChartWrapper option={govChartOption} style={{ height: "300px" }} />
//         </div>

//         <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 shadow-lg">
//           <h3 className="text-xs font-bold text-white uppercase tracking-wider mb-2">
//             Modèles économiques pratiqués
//           </h3>
//           <EChartWrapper option={bmChartOption} style={{ height: "300px" }} />
//         </div>
//       </div>

//       {/* Economic Intelligence secteur_icc Performance Section (EI-07) */}
//       <secteur_iccEconomicAnalysis selectedsecteur_iccName={selectedsecteur_iccName} />

//       {/* Acteurs in this secteur_icc */}
//       <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 space-y-4">
//         <h3 className="text-sm font-bold text-white uppercase tracking-wider">
//           Acteurs emblématiques dans le secteur ({secteur_iccActeurs.length})
//         </h3>
//         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
//           {secteur_iccActeurs.map((acteur) => (
//             <div
//               key={acteur.id}
//               onClick={() => setSelectedActeurForDetail(acteur)}
//               className="p-3 bg-slate-900/80 hover:bg-slate-900 rounded-xl border border-slate-700/70 hover:border-primary/60 cursor-pointer transition-all space-y-2 group"
//             >
//               <div className="flex items-start justify-between gap-2">
//                 <span className="font-bold text-xs text-white group-hover:text-primary">
//                   {acteur.nom_officiel}
//                 </span>
//                 <span className="text-[10px] text-slate-400 shrink-0">
//                   📍 acteur location
//                 </span>
//               </div>
//               <p className="text-[11px] text-slate-400 line-clamp-2">
//                 {acteur.description ||
//                   acteur.subsecteur_icc ||
//                   "Organisme culturel répertorié."}
//               </p>
//               <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800">
//                 <span>{acteur.type_acteur.split("(")[0]}</span>
//                 <span className="text-primary font-semibold flex items-center gap-1">
//                   Voir <Eye className="w-2.5 h-2.5" />
//                 </span>
//               </div>
//             </div>
//           ))}
//         </div>
//       </div>

//       {/* Cross-secteur_icc Comparative Table */}
//       <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 space-y-4">
//         <h3 className="text-sm font-bold text-white uppercase tracking-wider">
//           Tableau Comparatif Intersecteur_icciel ICC Tunisie
//         </h3>
//         <div className="overflow-x-auto">
//           <table className="w-full text-left text-xs text-slate-300">
//             <thead className="bg-slate-900 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-700">
//               <tr>
//                 <th className="py-2.5 px-4">Secteur ICC</th>
//                 <th className="py-2.5 px-4 text-center">Effectif d'Acteurs</th>
//                 <th className="py-2.5 px-4 text-center">Part du Référentiel</th>
//                 <th className="py-2.5 px-4">Pôle Régional Dominant</th>
//               </tr>
//             </thead>
//             <tbody className="divide-y divide-slate-800">
//               {allsecteur_iccsSummary.map((sec) => (
//                 <tr
//                   key={sec.name}
//                   className="hover:bg-slate-750 transition-colors"
//                 >
//                   <td className="py-3 px-4 flex items-center gap-2 font-semibold text-white">
//                     <span
//                       className="w-2.5 h-2.5 rounded-full"
//                       style={{ backgroundColor: sec.color }}
//                     />
//                     {sec.name}
//                   </td>
//                   <td className="py-3 px-4 text-center font-bold text-primary">
//                     {sec.count}
//                   </td>
//                   <td className="py-3 px-4 text-center">
//                     <div className="flex items-center justify-center gap-2">
//                       <div className="w-20 bg-slate-900 rounded-full h-1.5 overflow-hidden">
//                         <div
//                           className="h-full rounded-full"
//                           style={{
//                             width: `${sec.share}%`,
//                             backgroundColor: sec.color,
//                           }}
//                         />
//                       </div>
//                       <span className="text-[11px] font-mono text-slate-300">
//                         {sec.share}%
//                       </span>
//                     </div>
//                   </td>
//                   <td className="py-3 px-4 text-slate-300 font-medium">
//                     {sec.topGovernorate}
//                   </td>
//                 </tr>
//               ))}
//             </tbody>
//           </table>
//         </div>
//       </div>
//     </div>
//   );
// };
