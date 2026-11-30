// import React, { useState, useRef } from "react";
// import * as XLSX from "xlsx";
// import { useApp } from "../context/AppContext";
// import {
//   Upload,
//   FileSpreadsheet,
//   CheckCircle2,
//   AlertTriangle,
//   XCircle,
//   ArrowRight,
//   Database,
//   Download,
//   Check,
//   RefreshCw,
//   FileText,
//   Layers,
// } from "lucide-react";

// // Possible target fields to map
// const TARGET_FIELDS: {
//   key: keyof icc | "ignore";
//   label: string;
//   required?: boolean;
// }[] = [
//   { key: "nom_officiel", label: "Nom Officiel de l'acteur", required: true },
//   { key: "alternativeName", label: "Nom Alternatif / Sigle" },
//   {
//     key: "taxRegistrationNumber",
//     label: "Matricule Fiscal / RNE (Identifiant légal)",
//   },
//   { key: "description", label: "Description" },
//   { key: "secteur_icc", label: "Secteur Principal ICC", required: true },
//   { key: "subsecteur_icc", label: "Sous-secteur / Spécialisation" },
//   { key: " ", label: "Gouvernorat", required: true },
//   { key: "delegation", label: "Délégation" },
//   { key: "locality", label: "Localité" },
//   { key: "adresse", label: "Adresse physique" },
//   {
//     key: "geoPrecision",
//     label: "Précision Géographique (exact_address, approximate_locality, etc.)",
//   },
//   { key: "latitude", label: "Latitude (GPS précis uniquement)" },
//   { key: "longitude", label: "Longitude (GPS précis uniquement)" },
//   { key: "email", label: "Email Public" },
//   { key: "num", label: "Téléphone Public" },
//   { key: "website", label: "Site Web" },
//   { key: "type_acteur", label: "Type d'organisation" },
//   { key: "nature_juridique", label: "Statut Juridique" },
//   { key: "modele_eco", label: "Modèle Économique" },
//   {
//     key: "sourceReference",
//     label: "Référence Source (Document, Décret, Registre)",
//   },
//   { key: "sourceUrl", label: "URL Source" },
//   { key: "ignore", label: "— Ignorer cette colonne —" },
// ];

// export const DataImportPage: React.FC = () => {
//   const { acteurs, createActeur, refreshData } = useApp();
//   const fileInputRef = useRef<HTMLInputElement>(null);

//   // Workflow steps: 1: upload -> 2: mapping -> 3: preview & validation -> 4: complete
//   const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
//   const [fileName, setFileName] = useState("");
//   const [rawHeaders, setRawHeaders] = useState<string[]>([]);
//   const [rawRows, setRawRows] = useState<unknown[]>([]);
//   const [columnMapping, setColumnMapping] = useState<Record<string, string>>(
//     {},
//   );
//   const [previewItems, setPreviewItems] = useState<ImportPreviewItem[]>([]);
//   const [importReport, setImportReport] = useState<ImportReport | null>(null);
//   const [importing, setImporting] = useState(false);

//   // Handle file drop / upload
//   const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
//     const file = e.target.files?.[0];
//     if (!file) return;

//     setFileName(file.name);
//     const reader = new FileReader();

//     reader.onload = (evt) => {
//       try {
//         const data = evt.target?.result;
//         const workbook = XLSX.read(data, { type: "binary" });
//         const sheetName = workbook.SheetNames[0];
//         const worksheet = workbook.Sheets[sheetName];
//         const json = XLSX.lib.sheet_to_json<unknown>(worksheet, {
//           header: 1,
//         });

//         if (json.length < 2) {
//           alert(
//             "Le fichier sélectionné ne contient aucune donnée ou est vide.",
//           );
//           return;
//         }

//         const headers = (json[0] as string[]).map((h) =>
//           String(h || "").trim(),
//         );
//         const rows = json
//           .slice(1)
//           .filter(
//             (r: unknown[]) =>
//               r && r.some((c) => c !== undefined && c !== null && c !== ""),
//           );

//         setRawHeaders(headers);
//         setRawRows(rows);

//         // Auto-detect column mapping
//         const initialMapping: Record<string, string> = {};
//         headers.forEach((h) => {
//           const lower = h.toLowerCase();
//           if (
//             lower.includes("nom") ||
//             lower.includes("name") ||
//             lower.includes("organisme") ||
//             lower.includes("titre")
//           ) {
//             initialMapping[h] = "nom_officiel";
//           } else if (
//             lower.includes("matricule") ||
//             lower.includes("rne") ||
//             lower.includes("fiscal") ||
//             lower.includes("mf") ||
//             lower.includes("tax")
//           ) {
//             initialMapping[h] = "taxRegistrationNumber";
//           } else if (lower.includes("sigle") || lower.includes("alternat")) {
//             initialMapping[h] = "alternativeName";
//           } else if (lower.includes("desc") || lower.includes("présentation")) {
//             initialMapping[h] = "description";
//           } else if (
//             lower.includes("secteur") ||
//             lower.includes("secteur_icc") ||
//             lower.includes("branche")
//           ) {
//             initialMapping[h] = "secteur_icc";
//           } else if (lower.includes("sous") || lower.includes("spécialit")) {
//             initialMapping[h] = "subsecteur_icc";
//           } else if (
//             lower.includes("gouvernorat") ||
//             lower.includes("region") ||
//             lower.includes("région") ||
//             lower.includes("ville")
//           ) {
//             initialMapping[h] = " ";
//           } else if (
//             lower.includes("délégation") ||
//             lower.includes("delegation")
//           ) {
//             initialMapping[h] = "delegation";
//           } else if (lower.includes("adresse") || lower.includes("adresse")) {
//             initialMapping[h] = "adresse";
//           } else if (
//             lower.includes("précision") ||
//             lower.includes("precision")
//           ) {
//             initialMapping[h] = "geoPrecision";
//           } else if (lower.includes("lat")) {
//             initialMapping[h] = "latitude";
//           } else if (lower.includes("long") || lower.includes("lng")) {
//             initialMapping[h] = "longitude";
//           } else if (lower.includes("mail") || lower.includes("courriel")) {
//             initialMapping[h] = "email";
//           } else if (
//             lower.includes("tél") ||
//             lower.includes("num") ||
//             lower.includes("tel")
//           ) {
//             initialMapping[h] = "num";
//           } else if (lower.includes("web") || lower.includes("site")) {
//             initialMapping[h] = "website";
//           } else if (lower.includes("type") || lower.includes("forme")) {
//             initialMapping[h] = "type_acteur";
//           } else if (lower.includes("statut") || lower.includes("juridique")) {
//             initialMapping[h] = "nature_juridique";
//           } else if (lower.includes("modèle") || lower.includes("business")) {
//             initialMapping[h] = "modele_eco";
//           } else if (lower.includes("réf") || lower.includes("document")) {
//             initialMapping[h] = "sourceReference";
//           } else if (lower.includes("source") || lower.includes("url")) {
//             initialMapping[h] = "sourceUrl";
//           } else {
//             initialMapping[h] = "ignore";
//           }
//         });

//         setColumnMapping(initialMapping);
//         setStep(2);
//       } catch (err) {
//         console.error("Error parsing file:", err);
//         alert(
//           "Erreur lors de la lecture du fichier. Assurez-vous d'utiliser un fichier Excel (.xlsx, .xls) ou CSV valide.",
//         );
//       }
//     };

//     reader.readAsBinaryString(file);
//   };

//   // Run validation & duplicate detection
//   const handleProceedToValidation = () => {
//     const items: ImportPreviewItem[] = [];

//     // Map each raw row to an icc draft
//     rawRows.forEach((row, rowIndex) => {
//       const rowObj: Record<string, unknown> = {};
//       rawHeaders.forEach((header, colIndex) => {
//         rowObj[header] = row[colIndex];
//       });

//       const mapped: Partial<icc> = {};
//       Object.entries(columnMapping).forEach(([sourceCol, targetField]) => {
//         if (targetField !== "ignore") {
//           let val = rowObj[sourceCol];
//           if (targetField === "latitude" || targetField === "longitude") {
//             const num = parseFloat(val);
//             (mapped as unknown)[targetField] = isNaN(num) ? undefined : num;
//           } else {
//             (mapped as unknown)[targetField] = val ? String(val).trim() : "";
//           }
//         }
//       });

//       // Default fallbacks & sanitation
//       if (!mapped.secteur_icc) {
//         mapped.secteur_icc = "Arts visuels & Plastiques";
//       }
//       if (!mapped. ) {
//         mapped.  = "Tunis";
//       }
//       if (!mapped.type_acteur) {
//         mapped.type_acteur = "Entreprise privée (SARL, SUARL, SA)";
//       }

//       const errors: string[] = [];
//       const warnings: string[] = [];

//       // Check required
//       if (!mapped.nom_officiel) {
//         errors.push("Nom officiel manquant");
//       }

//       // Check Email format
//       if (
//         mapped.email &&
//         !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mapped.email)
//       ) {
//         warnings.push(`Email non conforme : ${mapped.email}`);
//       }

//       // Check coordinates & sanitize precision
//       const hasValidCoords =
//         typeof mapped.latitude === "number" &&
//         typeof mapped.longitude === "number" &&
//         !isNaN(mapped.latitude) &&
//         !isNaN(mapped.longitude);

//       if (hasValidCoords) {
//         if (!mapped.geoPrecision) {
//           mapped.geoPrecision = "exact_address";
//         }
//       } else {
//         mapped.latitude = undefined;
//         mapped.longitude = undefined;
//         if (!mapped.geoPrecision) {
//           mapped.geoPrecision = "unknown";
//         }
//         warnings.push(
//           "Coordonnées GPS absentes (précision positionnée sur inconnue)",
//         );
//       }

//       mapped.dataProvenance = "contributed";
//       mapped.acquisitionMethod = "file_import";

//       // Duplicate detection against existing database
//       const duplicates: {
//         acteur: icc;
//         similarity: number;
//         reason: string;
//       }[] = [];
//       const normName = (mapped.nom_officiel || "")
//         .toLowerCase()
//         .replace(/[^a-z0-9]/g, "");

//       acteurs.forEach((existing) => {
//         const existNorm = existing.nom_officiel
//           .toLowerCase()
//           .replace(/[^a-z0-9]/g, "");

//         if (normName && existNorm === normName) {
//           duplicates.push({
//             acteur: existing,
//             similarity: 1.0,
//             reason: "Dénomination identique à un acteur existant",
//           });
//         } else if (
//           mapped.email &&
//           existing.email &&
//           mapped.email.toLowerCase() ===
//             existing.email.toLowerCase()
//         ) {
//           duplicates.push({
//             acteur: existing,
//             similarity: 0.9,
//             reason: `Même adresse email (${existing.email})`,
//           });
//         } else if (
//           mapped.taxRegistrationNumber &&
//           existing.taxRegistrationNumber &&
//           mapped.taxRegistrationNumber.trim().toLowerCase() ===
//             existing.taxRegistrationNumber.trim().toLowerCase()
//         ) {
//           duplicates.push({
//             acteur: existing,
//             similarity: 1.0,
//             reason: `Même matricule fiscal (${existing.taxRegistrationNumber})`,
//           });
//         } else if (
//           normName &&
//           existNorm.includes(normName) &&
//           normName.length > 5
//         ) {
//           duplicates.push({
//             acteur: existing,
//             similarity: 0.75,
//             reason: "Nom très similaire",
//           });
//         }
//       });

//       items.push({
//         rawData: rowObj,
//         mappedActeur: mapped,
//         isValid: errors.length === 0,
//         errors,
//         warnings,
//         duplicateMatches: duplicates,
//         selected: errors.length === 0 && duplicates.length === 0, // auto select if clean
//       });
//     });

//     setPreviewItems(items);
//     setStep(3);
//   };

//   // Confirm import
//   const handleExecuteImport = async () => {
//     setImporting(true);
//     try {
//       const selectedItems = previewItems.filter((i) => i.selected && i.isValid);

//       for (const item of selectedItems) {
//         await createActeur(
//           {
//             ...item.mappedActeur,
//             validationStatus: "En attente",
//             isDemoData: false,
//             dataProvenance: "contributed",
//             acquisitionMethod: "file_import",
//             sourceReference:
//               item.mappedActeur.sourceReference ||
//               `Fichier importé: ${fileName}`,
//           },
//           `Importation Fichier (${fileName})`,
//         );
//       }

//       const report: ImportReport = {
//         timestamp: new Date().toISOString(),
//         filename: fileName,
//         totalRows: rawRows.length,
//         validRows: previewItems.filter((i) => i.isValid).length,
//         warningRows: previewItems.filter((i) => i.warnings.length > 0).length,
//         errorRows: previewItems.filter((i) => !i.isValid).length,
//         duplicateCount: previewItems.filter(
//           (i) => i.duplicateMatches.length > 0,
//         ).length,
//         importedCount: selectedItems.length,
//       };

//       setImportReport(report);
//       setStep(4);
//       await refreshData();
//     } catch (err) {
//       console.error(err);
//       alert("Erreur lors de la sauvegarde des fiches importées.");
//     } finally {
//       setImporting(false);
//     }
//   };

//   // Sample template download
//   const handleDownloadSample = (format: "csv" | "xlsx") => {
//     const sample = [
//       {
//         "Nom Officiel": "Atelier Numérique de la Médina",
//         "Nom Alternatif": "ANM Tunis",
//         "Matricule Fiscal": "1823901/A",
//         Description:
//           "Laboratoire de numérisation patrimoniale et fabrication artisanale.",
//         Secteur: "Tiers-lieux & Fablabs culturels",
//         "Sous-secteur": "Fablab culturel",
//         Gouvernorat: "Tunis",
//         Délégation: "Médina",
//         Adresse: "12 Rue de la Kasbah, 1006 Tunis",
//         Précision: "exact_address",
//         Latitude: 36.799,
//         Longitude: 10.171,
//         Email: "contact@anm.tn",
//         Téléphone: "+216 71 234 567",
//         "Site Web": "https://anm-tunis.tn",
//         Type: "Association culturelle / ONG",
//         Statut: "Association (Loi 2011-88)",
//         "Référence Source": "JORT N°45/2018 - Agrément culturel",
//         Source: "https://culture.gov.tn",
//       },
//       {
//         "Nom Officiel": "Festival International des Oasis de Tozeur",
//         "Nom Alternatif": "Festival des Oasis",
//         "Matricule Fiscal": "0981240/C",
//         Description:
//           "Célébration des traditions oasiennes, musiques nomades et patrimoine saharien.",
//         Secteur: "Musique, Spectacle vivant & Théâtre",
//         "Sous-secteur": "Festival traditionnel saharien",
//         Gouvernorat: "Tozeur",
//         Délégation: "Tozeur",
//         Adresse: "Palmeraie de Tozeur",
//         Précision: "approximate_locality",
//         Latitude: 33.919,
//         Longitude: 8.133,
//         Email: "info@festivaloasis.tn",
//         Téléphone: "+216 76 450 120",
//         "Site Web": "https://tozeur-festival.tn",
//         Type: "Association culturelle / ONG",
//         Statut: "Association (Loi 2011-88)",
//         "Référence Source": "Fédération des festivals de Tunisie 2023",
//         Source: "https://tozeur.gov.tn",
//       },
//     ];

//     const worksheet = XLSX.lib.json_to_sheet(sample);
//     const workbook = XLSX.lib.book_new();
//     XLSX.lib.book_append_sheet(workbook, worksheet, "Modele_Import_ICC");

//     if (format === "xlsx") {
//       XLSX.writeFile(workbook, "modele_import_icc_tunisie.xlsx");
//     } else {
//       XLSX.writeFile(workbook, "modele_import_icc_tunisie.csv");
//     }
//   };

//   return (
//     <div className="p-6 max-w-6xl mx-auto space-y-6">
//       {/* Header */}
//       <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
//         <div>
//           <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
//             <FileSpreadsheet className="w-6 h-6 text-secondary" />
//             Module d'Importation Excel & CSV
//           </h1>
//           <p className="text-slate-400 text-xs mt-1">
//             Chargement en masse, détection automatique des colonnes, audit des
//             doublons et homologation par lot.
//           </p>
//         </div>

//         {/* Template Downloads */}
//         <div className="flex items-center gap-2">
//           <button
//             onClick={() => handleDownloadSample("xlsx")}
//             className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
//           >
//             <Download className="w-3.5 h-3.5 text-primary" />
//             Télécharger modèle Excel
//           </button>
//           <button
//             onClick={() => handleDownloadSample("csv")}
//             className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
//           >
//             <Download className="w-3.5 h-3.5 text-secondary" />
//             Modèle CSV
//           </button>
//         </div>
//       </div>

//       {/* Stepper Navigation */}
//       <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 flex items-center justify-between gap-2 overflow-x-auto text-xs">
//         <div
//           className={`flex items-center gap-2 font-bold ${step === 1 ? "text-primary" : "text-slate-400"}`}
//         >
//           <span
//             className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step === 1 ? "bg-primary text-slate-950" : "bg-slate-700 text-white"}`}
//           >
//             1
//           </span>
//           1. Chargement Fichier
//         </div>
//         <ArrowRight className="w-4 h-4 text-slate-600 shrink-0" />

//         <div
//           className={`flex items-center gap-2 font-bold ${step === 2 ? "text-primary" : "text-slate-400"}`}
//         >
//           <span
//             className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step === 2 ? "bg-primary text-slate-950" : "bg-slate-700 text-white"}`}
//           >
//             2
//           </span>
//           2. Mapping des Colonnes
//         </div>
//         <ArrowRight className="w-4 h-4 text-slate-600 shrink-0" />

//         <div
//           className={`flex items-center gap-2 font-bold ${step === 3 ? "text-primary" : "text-slate-400"}`}
//         >
//           <span
//             className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step === 3 ? "bg-primary text-slate-950" : "bg-slate-700 text-white"}`}
//           >
//             3
//           </span>
//           3. Détection Doublons & Conflits
//         </div>
//         <ArrowRight className="w-4 h-4 text-slate-600 shrink-0" />

//         <div
//           className={`flex items-center gap-2 font-bold ${step === 4 ? "text-primary" : "text-slate-400"}`}
//         >
//           <span
//             className={`w-6 h-6 rounded-full flex items-center justify-center text-xs ${step === 4 ? "bg-primary text-slate-950" : "bg-slate-700 text-white"}`}
//           >
//             4
//           </span>
//           4. Rapport d'Intégration
//         </div>
//       </div>

//       {/* Step 1: Upload */}
//       {step === 1 && (
//         <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-8 text-center space-y-6">
//           <div
//             onClick={() => fileInputRef.current?.click()}
//             className="border-2 border-dashed border-slate-600 hover:border-primary/80 rounded-2xl p-12 bg-slate-900/50 hover:bg-slate-900 cursor-pointer transition-all group space-y-4"
//           >
//             <div className="w-16 h-16 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mx-auto group-hover:scale-105 transition-transform">
//               <Upload className="w-8 h-8" />
//             </div>
//             <div>
//               <h3 className="text-base font-bold text-white">
//                 Glissez-déposez un fichier Excel (.xlsx, .xls) ou CSV
//               </h3>
//               <p className="text-xs text-slate-400 mt-1">
//                 Ou cliquez ici pour sélectionner un fichier sur votre ordinateur
//               </p>
//             </div>
//             <div className="text-[11px] text-slate-500">
//               Prise en charge de jeux de données allant jusqu'à plusieurs
//               milliers de lignes
//             </div>
//           </div>
//           <input
//             ref={fileInputRef}
//             type="file"
//             accept=".xlsx, .xls, .csv"
//             onChange={handleFileUpload}
//             className="hidden"
//           />
//         </div>
//       )}

//       {/* Step 2: Mapping */}
//       {step === 2 && (
//         <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 space-y-6">
//           <div className="flex items-center justify-between border-b border-slate-700 pb-4">
//             <div>
//               <h3 className="text-base font-bold text-white">
//                 Mapping intelligent des colonnes
//               </h3>
//               <p className="text-xs text-slate-400">
//                 Fichier :{" "}
//                 <span className="text-primary font-mono">{fileName}</span> (
//                 {rawRows.length} lignes détectées)
//               </p>
//             </div>
//             <button
//               onClick={() => setStep(1)}
//               className="text-xs text-slate-400 hover:text-slate-200"
//             >
//               Changer de fichier
//             </button>
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//             {rawHeaders.map((header) => (
//               <div
//                 key={header}
//                 className="p-3 bg-slate-900 rounded-xl border border-slate-700 flex flex-col justify-between gap-2"
//               >
//                 <div className="flex items-center justify-between">
//                   <span className="font-semibold text-xs text-slate-200 truncate">
//                     {header}
//                   </span>
//                   <span className="text-[10px] text-slate-500 font-mono">
//                     Ex:{" "}
//                     {String(
//                       rawRows[0]?.[rawHeaders.indexOf(header)] || "—",
//                     ).substring(0, 30)}
//                   </span>
//                 </div>
//                 <div className="flex items-center gap-2">
//                   <span className="text-xs text-slate-500">➔ Associer à :</span>
//                   <select
//                     value={columnMapping[header] || "ignore"}
//                     onChange={(e) =>
//                       setColumnMapping({
//                         ...columnMapping,
//                         [header]: e.target.value,
//                       })
//                     }
//                     className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-primary font-medium focus:outline-none focus:border-primary"
//                   >
//                     {TARGET_FIELDS.map((tf) => (
//                       <option key={tf.key} value={tf.key}>
//                         {tf.label} {tf.required ? "*" : ""}
//                       </option>
//                     ))}
//                   </select>
//                 </div>
//               </div>
//             ))}
//           </div>

//           <div className="flex items-center justify-between pt-4 border-t border-slate-700">
//             <button
//               onClick={() => setStep(1)}
//               className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-semibold"
//             >
//               Retour
//             </button>
//             <button
//               onClick={handleProceedToValidation}
//               className="px-6 py-2 bg-primary hover:bg-primary text-white rounded-lg text-xs font-bold flex items-center gap-1.5 shadow"
//             >
//               Vérifier les données & Détecter les doublons ➔
//             </button>
//           </div>
//         </div>
//       )}

//       {/* Step 3: Preview & Conflicts */}
//       {step === 3 && (
//         <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 space-y-6">
//           <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-700 pb-4">
//             <div>
//               <h3 className="text-base font-bold text-white">
//                 Analyse des données et Détection de doublons
//               </h3>
//               <p className="text-xs text-slate-400">
//                 {previewItems.filter((i) => i.selected).length} sur{" "}
//                 {previewItems.length} fiches sélectionnées pour l'import.
//               </p>
//             </div>

//             <div className="flex items-center gap-2">
//               <button
//                 onClick={() =>
//                   setPreviewItems(
//                     previewItems.map((item) => ({
//                       ...item,
//                       selected: item.isValid,
//                     })),
//                   )
//                 }
//                 className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded text-xs font-medium"
//               >
//                 Tout sélectionner
//               </button>
//               <button
//                 onClick={() =>
//                   setPreviewItems(
//                     previewItems.map((item) => ({ ...item, selected: false })),
//                   )
//                 }
//                 className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-slate-400 rounded text-xs font-medium"
//               >
//                 Tout désélectionner
//               </button>
//             </div>
//           </div>

//           {/* Records preview table */}
//           <div className="overflow-x-auto max-h-[460px] overflow-y-auto border border-slate-700 rounded-xl">
//             <table className="w-full text-left text-xs text-slate-300">
//               <thead className="bg-slate-900 sticky top-0 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-700 z-10">
//                 <tr>
//                   <th className="py-2.5 px-3 w-10">Select</th>
//                   <th className="py-2.5 px-3">Nom Détecté</th>
//                   <th className="py-2.5 px-3">Gouvernorat</th>
//                   <th className="py-2.5 px-3">Secteur</th>
//                   <th className="py-2.5 px-3">Contact</th>
//                   <th className="py-2.5 px-3">État & Alertes</th>
//                 </tr>
//               </thead>
//               <tbody className="divide-y divide-slate-800 bg-slate-900/60">
//                 {previewItems.map((item, idx) => {
//                   const hasDuplicates = item.duplicateMatches.length > 0;
//                   const hasErrors = item.errors.length > 0;
//                   return (
//                     <tr
//                       key={idx}
//                       className={`hover:bg-slate-800/80 transition-colors ${
//                         hasErrors
//                           ? "bg-rose-950/20"
//                           : hasDuplicates
//                             ? "bg-amber-950/20"
//                             : ""
//                       }`}
//                     >
//                       <td className="py-2.5 px-3">
//                         <input
//                           type="checkbox"
//                           checked={item.selected}
//                           disabled={!item.isValid}
//                           onChange={(e) => {
//                             const updated = [...previewItems];
//                             updated[idx].selected = e.target.checked;
//                             setPreviewItems(updated);
//                           }}
//                           className="rounded text-primary bg-slate-800 border-slate-700"
//                         />
//                       </td>
//                       <td className="py-2.5 px-3">
//                         <div className="font-bold text-white">
//                           {item.mappedActeur.nom_officiel || (
//                             <span className="text-rose-400 italic">
//                               Sans nom
//                             </span>
//                           )}
//                         </div>
//                         {item.mappedActeur.alternativeName && (
//                           <div className="text-[10px] text-slate-400">
//                             {item.mappedActeur.alternativeName}
//                           </div>
//                         )}
//                       </td>
//                       <td className="py-2.5 px-3">
//                         <div>{item.mappedActeur.  || "—"}</div>
//                       </td>
//                       <td className="py-2.5 px-3">
//                         <div className="text-primary font-medium">
//                           {item.mappedActeur.secteur_icc?.split(",")[0]}
//                         </div>
//                       </td>
//                       <td className="py-2.5 px-3">
//                         <div className="text-[11px] text-slate-300">
//                           {item.mappedActeur.email ||
//                             item.mappedActeur.website ||
//                             "—"}
//                         </div>
//                       </td>
//                       <td className="py-2.5 px-3">
//                         {hasErrors ? (
//                           <div className="flex items-center gap-1 text-rose-400 text-[11px] font-semibold">
//                             <XCircle className="w-3.5 h-3.5" />
//                             {item.errors.join(", ")}
//                           </div>
//                         ) : hasDuplicates ? (
//                           <div className="space-y-0.5">
//                             <div className="flex items-center gap-1 text-amber-400 text-[11px] font-semibold">
//                               <AlertTriangle className="w-3.5 h-3.5" />
//                               Doublon suspect ({item.duplicateMatches[0].reason}
//                               )
//                             </div>
//                             <div className="text-[10px] text-slate-400">
//                               En conflit avec :{" "}
//                               {item.duplicateMatches[0].acteur.nom_officiel}
//                             </div>
//                           </div>
//                         ) : (
//                           <div className="flex items-center gap-1 text-accent text-[11px] font-semibold">
//                             <CheckCircle2 className="w-3.5 h-3.5" />
//                             Prêt pour import
//                           </div>
//                         )}
//                       </td>
//                     </tr>
//                   );
//                 })}
//               </tbody>
//             </table>
//           </div>

//           <div className="flex items-center justify-between pt-4 border-t border-slate-700">
//             <button
//               onClick={() => setStep(2)}
//               className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg text-xs font-semibold"
//             >
//               Retour au mapping
//             </button>
//             <button
//               onClick={handleExecuteImport}
//               disabled={
//                 importing || previewItems.filter((i) => i.selected).length === 0
//               }
//               className="px-6 py-2.5 bg-primary hover:bg-primary disabled:opacity-40 text-white rounded-lg text-xs font-bold flex items-center gap-2 shadow-lg"
//             >
//               <Database className="w-4 h-4" />
//               {importing
//                 ? "Importation en cours..."
//                 : `Confirmer l'importation (${previewItems.filter((i) => i.selected).length} acteurs)`}
//             </button>
//           </div>
//         </div>
//       )}

//       {/* Step 4: Final Report */}
//       {step === 4 && importReport && (
//         <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-8 space-y-6 shadow-xl animate-in fade-in">
//           <div className="flex items-center gap-3">
//             <div className="w-12 h-12 rounded-xl bg-accent/20 text-accent flex items-center justify-center">
//               <Check className="w-6 h-6" />
//             </div>
//             <div>
//               <h3 className="text-xl font-black text-white">
//                 Importation terminée avec succès !
//               </h3>
//               <p className="text-xs text-slate-400 mt-0.5">
//                 Rapport d'audit pour le fichier{" "}
//                 <span className="font-mono text-white">
//                   {importReport.filename}
//                 </span>
//               </p>
//             </div>
//           </div>

//           {/* Stats Grid */}
//           <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
//             <div className="bg-slate-900 p-4 rounded-xl border border-slate-700 text-center">
//               <div className="text-2xl font-black text-primary">
//                 {importReport.importedCount}
//               </div>
//               <div className="text-xs text-slate-400 mt-1">
//                 Acteurs importés
//               </div>
//             </div>
//             <div className="bg-slate-900 p-4 rounded-xl border border-slate-700 text-center">
//               <div className="text-2xl font-black text-white">
//                 {importReport.totalRows}
//               </div>
//               <div className="text-xs text-slate-400 mt-1">
//                 Lignes analysées
//               </div>
//             </div>
//             <div className="bg-slate-900 p-4 rounded-xl border border-slate-700 text-center">
//               <div className="text-2xl font-black text-amber-400">
//                 {importReport.duplicateCount}
//               </div>
//               <div className="text-xs text-slate-400 mt-1">
//                 Doublons détectés
//               </div>
//             </div>
//             <div className="bg-slate-900 p-4 rounded-xl border border-slate-700 text-center">
//               <div className="text-2xl font-black text-rose-400">
//                 {importReport.errorRows}
//               </div>
//               <div className="text-xs text-slate-400 mt-1">Lignes rejetées</div>
//             </div>
//           </div>

//           <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-700 text-xs text-slate-300 space-y-2">
//             <div className="font-semibold text-white">
//               Remarques de traçabilité :
//             </div>
//             <p>
//               Toutes les nouvelles fiches ont été enregistrées avec le statut
//               d'homologation{" "}
//               <span className="text-amber-400 font-bold">"En attente"</span> et
//               le tag d'audit{" "}
//               <span className="text-primary font-mono">
//                 Importation Fichier ({importReport.filename})
//               </span>
//               . Elles sont immédiatement consultables dans le répertoire et la
//               carte interactive.
//             </p>
//           </div>

//           <div className="flex justify-end gap-3 pt-2">
//             <button
//               onClick={() => {
//                 setStep(1);
//                 setRawHeaders([]);
//                 setRawRows([]);
//                 setPreviewItems([]);
//               }}
//               className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold"
//             >
//               Importer un autre fichier
//             </button>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// };
