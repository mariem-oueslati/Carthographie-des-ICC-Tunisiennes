// import React, { useState } from "react";
// import { useApp } from "../context/AppContext";

// import {
//   PlusCircle,
//   Save,
//   CheckCircle2,
//   Building,
//   Layers,
//   MapPin,
//   FileCheck,
//   /*AlertTriangle,*/
//   Info,
// } from "lucide-react";

// export const DataCollectionPage: React.FC = () => {
//   const { createActeur, setSelectedActeurForDetail } = useApp();

//   // Form state
//   const [formData, setFormData] = useState<Partial<icc>>({
//     nom_officiel: "",
//     alternativeName: "",
//     taxRegistrationNumber: "",
//     description: "",
//     website: "",
//     email: "",
//     num: "",
//     type_acteur: "Entreprise privée (SARL, SUARL, SA)",
//     nature_juridique: "SARL / SUARL",
//     secteur_icc: "Arts visuels & Plastiques",
//     subsecteur_icc: "",
//     secondarysecteur_iccs: [],
//     activities: [],
//     modele_eco: "Modèle hybride / Mixte",
//      : "Tunis",
//     delegation: "",
//     locality: "",
//     adresse: "",
//     latitude: undefined,
//     longitude: undefined,
//     geoPrecision: "unknown",
//     approximateLatitude: undefined,
//     approximateLongitude: undefined,
//     sourceUrl: "",
//     sourceReference: "",
//     confidenceLevel: "Moyen",
//     tags: [],
//   });

//   const [contributorName, setContributorName] = useState(
//     "Enquêteur de terrain ICC",
//   );
//   const [activityInput, setActivityInput] = useState("");
//   const [formErrors, setFormErrors] = useState<Record<string, string>>({});
//   const [successSubmitted, setSuccessSubmitted] = useState<icc | null>(null);

//   //   update respecting geographic precision: NEVER assign   centroid as exact building coordinates!
//   const handleGovernorateChange = (govName:  ) => {
//     const govInfo = GOVERNORATES.find((g) => g.name === govName);
//     setFormData((prev) => {
//       const isGovCentroid = prev.geoPrecision === "governorate_centroid";
//       return {
//         ...prev,
//          : govName,
//         // Approximate coordinates updated for regional statistics only
//         approximateLatitude: govInfo ? govInfo.centroidLat : undefined,
//         approximateLongitude: govInfo ? govInfo.centroidLng : undefined,
//         // Exact building coordinates must remain undefined if not surveyed
//         latitude: isGovCentroid ? undefined : prev.latitude,
//         longitude: isGovCentroid ? undefined : prev.longitude,
//       };
//     });
//   };

//   const handleGeoPrecisionChange = (precision: GeographicPrecision) => {
//     const govInfo = GOVERNORATES.find((g) => g.name === formData. );
//     setFormData((prev) => {
//       if (precision === "governorate_centroid") {
//         return {
//           ...prev,
//           geoPrecision: precision,
//           latitude: undefined, // Explicitly clear exact coordinates
//           longitude: undefined,
//           approximateLatitude: govInfo ? govInfo.centroidLat : undefined,
//           approximateLongitude: govInfo ? govInfo.centroidLng : undefined,
//         };
//       } else if (precision === "unknown") {
//         return {
//           ...prev,
//           geoPrecision: precision,
//           latitude: undefined,
//           longitude: undefined,
//           approximateLatitude: undefined,
//           approximateLongitude: undefined,
//         };
//       } else {
//         return {
//           ...prev,
//           geoPrecision: precision,
//         };
//       }
//     });
//   };

//   const handleAddActivity = () => {
//     if (
//       activityInput.trim() &&
//       !formData.activities?.includes(activityInput.trim())
//     ) {
//       setFormData((prev) => ({
//         ...prev,
//         activities: [...(prev.activities || []), activityInput.trim()],
//       }));
//       setActivityInput("");
//     }
//   };

//   const handleRemoveActivity = (idx: number) => {
//     setFormData((prev) => ({
//       ...prev,
//       activities: prev.activities?.filter((_, i) => i !== idx),
//     }));
//   };

//   const toggleSecondarysecteur_icc = (sec: secteur_icc) => {
//     setFormData((prev) => {
//       const current = prev.secondarysecteur_iccs || [];
//       if (current.includes(sec)) {
//         return { ...prev, secondarysecteur_iccs: current.filter((s) => s !== sec) };
//       } else {
//         return { ...prev, secondarysecteur_iccs: [...current, sec] };
//       }
//     });
//   };

//   // Validation
//   const validate = () => {
//     const errors: Record<string, string> = {};

//     if (!formData.nom_officiel?.trim()) {
//       errors.nom_officiel =
//         "La dénomination officielle de l'acteur est obligatoire.";
//     }
//     if (!formData. ) {
//       errors.  = "Le gouvernorat d'implantation est requis.";
//     }
//     if (!formData.secteur_icc) {
//       errors.secteur_icc = "Le secteur ICC principal est requis.";
//     }
//     if (
//       formData.email &&
//       !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)
//     ) {
//       errors.email = "Format d'adresse email non valide.";
//     }
//     if (formData.website && !/^https?:\/\//i.test(formData.website)) {
//       errors.website =
//         "L'adresse du site web doit commencer par http:// ou https://";
//     }

//     // Geographic precision check
//     if (formData.geoPrecision === "exact_address") {
//       if (
//         typeof formData.latitude !== "number" ||
//         typeof formData.longitude !== "number"
//       ) {
//         errors.geoPrecision =
//           'Pour une précision "Adresse exacte", vous devez saisir les coordonnées GPS exactes.';
//       }
//     }

//     setFormErrors(errors);
//     return Object.keys(errors).length === 0;
//   };

//   const handleSubmit = async (e: React.FormEvent) => {
//     e.preventDefault();
//     if (!validate()) return;

//     // Requirement: "All new contributions must initially have the status 'Pending validation'"
//     const created = await createActeur(
//       {
//         ...formData,
//         validationStatus: "En attente",
//         isDemoData: false,
//         dataProvenance: "contributed",
//         isSourceVerified: Boolean(
//           formData.sourceUrl || formData.sourceReference,
//         ),
//       },
//       contributorName || "Contributeur de terrain",
//     );

//     setSuccessSubmitted(created);
//   };

//   const handleResetForm = () => {
//     setFormData({
//       nom_officiel: "",
//       alternativeName: "",
//       taxRegistrationNumber: "",
//       description: "",
//       website: "",
//       email: "",
//       num: "",
//       type_acteur: "Entreprise privée (SARL, SUARL, SA)",
//       nature_juridique: "SARL / SUARL",
//       secteur_icc: "Arts visuels & Plastiques",
//       subsecteur_icc: "",
//       secondarysecteur_iccs: [],
//       activities: [],
//       modele_eco: "Modèle hybride / Mixte",
//        : "Tunis",
//       delegation: "",
//       locality: "",
//       adresse: "",
//       latitude: undefined,
//       longitude: undefined,
//       geoPrecision: "unknown",
//       sourceUrl: "",
//       sourceReference: "",
//       confidenceLevel: "Moyen",
//       tags: [],
//     });
//     setFormErrors({});
//     setSuccessSubmitted(null);
//   };

//   return (
//     <div className="p-6 max-w-5xl mx-auto space-y-6">
//       {/* Header */}
//       <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
//         <div>
//           <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
//             <PlusCircle className="w-6 h-6 text-accent" />
//             Ajouter un Acteur ICC
//           </h1>
//         </div>
//       </div>

//       {/* Success Notification */}
//       {successSubmitted && (
//         <div className="bg-emerald-950/70 border border-accent/50 rounded-2xl p-6 text-emerald-200 shadow-xl space-y-3 animate-in fade-in">
//           <div className="flex items-center gap-3">
//             <CheckCircle2 className="w-7 h-7 text-accent shrink-0" />
//             <div>
//               <h3 className="text-base font-bold text-white">
//                 Acteur enregistré avec succès !
//               </h3>
//               <p className="text-xs text-emerald-300">
//                 L'acteur <strong>{successSubmitted.nom_officiel}</strong> (
//                 {successSubmitted. }) a été sauvegardé avec le niveau
//                 de précision géographique{" "}
//                 <strong>"{successSubmitted.geoPrecision}"</strong>.
//               </p>
//             </div>
//           </div>
//           <div className="flex items-center gap-3 pt-2">
//             <button
//               onClick={() => setSelectedActeurForDetail(successSubmitted)}
//               className="px-4 py-1.5 bg-accent hover:bg-accent text-white rounded-lg text-xs font-bold"
//             >
//               Consulter la fiche créée
//             </button>
//             <button
//               onClick={handleResetForm}
//               className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold"
//             >
//               Ajouter un autre acteur
//             </button>
//           </div>
//         </div>
//       )}

//       {/* Form */}
//       <form onSubmit={handleSubmit} className="space-y-6">
//         {/* Step 1: Identification & Organisme */}
//         <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-lg space-y-4">
//           <div className="flex items-center gap-2 text-white font-bold text-sm border-b border-slate-700 pb-3">
//             <Building className="w-4 h-4 text-primary" />
//             <span>1. Nature Juridique</span>
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
//             <div className="md:col-span-2">
//               <label className="block text-xs font-semibold text-slate-300 mb-1">
//                 Dénomination officielle de l'acteur *
//               </label>
//               <input
//                 type="text"
//                 placeholder="Ex: Centre d'Art Contemporain Dar El Hena"
//                 value={formData.nom_officiel}
//                 onChange={(e) =>
//                   setFormData({ ...formData, nom_officiel: e.target.value })
//                 }
//                 className={`w-full bg-slate-900 border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary ${
//                   formErrors.nom_officiel
//                     ? "border-rose-500"
//                     : "border-slate-700"
//                 }`}
//               />
//               {formErrors.nom_officiel && (
//                 <span className="text-rose-400 text-[11px] mt-1 block">
//                   {formErrors.nom_officiel}
//                 </span>
//               )}
//             </div>

//             <div>
//               <label className="block text-xs font-semibold text-slate-300 mb-1">
//                 Matricule fiscal / RNE
//               </label>
//               <input
//                 type="text"
//                 placeholder="Ex: 1234567/A/M/000"
//                 value={formData.taxRegistrationNumber}
//                 onChange={(e) =>
//                   setFormData({
//                     ...formData,
//                     taxRegistrationNumber: e.target.value,
//                   })
//                 }
//                 className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
//               />
//             </div>
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//             <div>
//               <label className="block text-xs font-semibold text-slate-300 mb-1">
//                 Nom alternatif / Sigle usuel
//               </label>
//               <input
//                 type="text"
//                 placeholder="Ex: Dar El Hena"
//                 value={formData.alternativeName}
//                 onChange={(e) =>
//                   setFormData({ ...formData, alternativeName: e.target.value })
//                 }
//                 className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
//               />
//             </div>

//             <div>
//               <label className="block text-xs font-semibold text-slate-300 mb-1">
//                 Typologie d'organisation
//               </label>
//               <select
//                 value={formData.type_acteur}
//                 onChange={(e) =>
//                   setFormData({
//                     ...formData,
//                     type_acteur: e.target.value as type_acteur,
//                   })
//                 }
//                 className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
//               >
//                 {ORGANIZATION_TYPES.map((t) => (
//                   <option key={t} value={t}>
//                     {t}
//                   </option>
//                 ))}
//               </select>
//             </div>
//           </div>

//           <div>
//             <label className="block text-xs font-semibold text-slate-300 mb-1">
//               Description institutionnelle & mission
//             </label>
//             <textarea
//               rows={3}
//               placeholder="Présentation des missions culturelles, histoire, vocation, public cible..."
//               value={formData.description}
//               onChange={(e) =>
//                 setFormData({ ...formData, description: e.target.value })
//               }
//               className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
//             />
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//             <div>
//               <label className="block text-xs font-semibold text-slate-300 mb-1">
//                 Statut juridique
//               </label>
//               <select
//                 value={formData.nature_juridique}
//                 onChange={(e) =>
//                   setFormData({
//                     ...formData,
//                     nature_juridique: e.target.value as nature_juridique,
//                   })
//                 }
//                 className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
//               >
//                 {LEGAL_STATUSES.map((s) => (
//                   <option key={s} value={s}>
//                     {s}
//                   </option>
//                 ))}
//               </select>
//             </div>

//             <div>
//               <label className="block text-xs font-semibold text-slate-300 mb-1">
//                 Modèle économique
//               </label>
//               <select
//                 value={formData.modele_eco}
//                 onChange={(e) =>
//                   setFormData({
//                     ...formData,
//                     modele_eco: e.target.value as modele_eco,
//                   })
//                 }
//                 className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
//               >
//                 {BUSINESS_MODELS.map((bm) => (
//                   <option key={bm} value={bm}>
//                     {bm}
//                   </option>
//                 ))}
//               </select>
//             </div>
//           </div>

//           {/* Contact points */}
//           <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
//             <div>
//               <label className="block text-xs font-semibold text-slate-300 mb-1">
//                 Email public professionnel
//               </label>
//               <input
//                 type="email"
//                 placeholder="contact@exemple.tn"
//                 value={formData.email}
//                 onChange={(e) =>
//                   setFormData({ ...formData, email: e.target.value })
//                 }
//                 className={`w-full bg-slate-900 border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary ${
//                   formErrors.email
//                     ? "border-rose-500"
//                     : "border-slate-700"
//                 }`}
//               />
//               {formErrors.email && (
//                 <span className="text-rose-400 text-[11px] mt-1 block">
//                   {formErrors.email}
//                 </span>
//               )}
//             </div>

//             <div>
//               <label className="block text-xs font-semibold text-slate-300 mb-1">
//                 Téléphone public
//               </label>
//               <input
//                 type="text"
//                 placeholder="+216 71 000 000"
//                 value={formData.num}
//                 onChange={(e) =>
//                   setFormData({ ...formData, num: e.target.value })
//                 }
//                 className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
//               />
//             </div>

//             <div>
//               <label className="block text-xs font-semibold text-slate-300 mb-1">
//                 Site Web officiel
//               </label>
//               <input
//                 type="text"
//                 placeholder="https://www.exemple.tn"
//                 value={formData.website}
//                 onChange={(e) =>
//                   setFormData({ ...formData, website: e.target.value })
//                 }
//                 className={`w-full bg-slate-900 border rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary ${
//                   formErrors.website ? "border-rose-500" : "border-slate-700"
//                 }`}
//               />
//               {formErrors.website && (
//                 <span className="text-rose-400 text-[11px] mt-1 block">
//                   {formErrors.website}
//                 </span>
//               )}
//             </div>
//           </div>
//         </div>

//         {/* Step 2: Secteurs & Activités */}
//         <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-lg space-y-4">
//           <div className="flex items-center gap-2 text-white font-bold text-sm border-b border-slate-700 pb-3">
//             <Layers className="w-4 h-4 text-secondary" />
//             <span>2. Classification secteur_iccielle & Spécialités</span>
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//             <div>
//               <label className="block text-xs font-semibold text-slate-300 mb-1">
//                 Secteur Principal ICC *
//               </label>
//               <select
//                 value={formData.secteur_icc}
//                 onChange={(e) =>
//                   setFormData({
//                     ...formData,
//                     secteur_icc: e.target.value as secteur_icc,
//                   })
//                 }
//                 className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
//               >
//                 {secteur_icc.map((s) => (
//                   <option key={s.name} value={s.name}>
//                     {s.name}
//                   </option>
//                 ))}
//               </select>
//             </div>

//             <div>
//               <label className="block text-xs font-semibold text-slate-300 mb-1">
//                 Sous-secteur / Spécialisation
//               </label>
//               <input
//                 type="text"
//                 placeholder="Ex: Céramique d'art, Studio d'animation 2D/3D..."
//                 value={formData.subsecteur_icc}
//                 onChange={(e) =>
//                   setFormData({ ...formData, subsecteur_icc: e.target.value })
//                 }
//                 className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
//               />
//             </div>
//           </div>

//           {/* Secondary secteur_iccs */}
//           <div>
//             <label className="block text-xs font-semibold text-slate-300 mb-2">
//               Secteurs Secondaires (Pluridisciplinarité)
//             </label>
//             <div className="flex flex-wrap gap-2">
//               {secteur_icc.filter((s) => s.name !== formData.secteur_icc).map(
//                 (sec) => {
//                   const isSelected = formData.secondarysecteur_iccs?.includes(
//                     sec.name,
//                   );
//                   return (
//                     <button
//                       key={sec.name}
//                       type="button"
//                       onClick={() => toggleSecondarysecteur_icc(sec.name)}
//                       className={`px-3 py-1 rounded-lg text-xs font-medium border transition-colors ${
//                         isSelected
//                           ? "bg-primary/20 text-primary border-primary/50"
//                           : "bg-slate-900 text-slate-400 border-slate-700 hover:border-slate-600"
//                       }`}
//                     >
//                       {isSelected ? "✓ " : "+ "}
//                       {sec.name.split(",")[0]}
//                     </button>
//                   );
//                 },
//               )}
//             </div>
//           </div>

//           {/* Activities tags */}
//           <div>
//             <label className="block text-xs font-semibold text-slate-300 mb-1">
//               Activités concrètes
//             </label>
//             <div className="flex items-center gap-2 mb-2">
//               <input
//                 type="text"
//                 placeholder="Ex: Ateliers d'initiation, Expositions, Résidences artistiques..."
//                 value={activityInput}
//                 onChange={(e) => setActivityInput(e.target.value)}
//                 onKeyDown={(e) => {
//                   if (e.key === "Enter") {
//                     e.preventDefault();
//                     handleAddActivity();
//                   }
//                 }}
//                 className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-primary"
//               />
//               <button
//                 type="button"
//                 onClick={handleAddActivity}
//                 className="px-3 py-1.5 bg-slate-700 hover:bg-slate-600 text-white rounded-lg text-xs font-semibold"
//               >
//                 Ajouter
//               </button>
//             </div>
//             <div className="flex flex-wrap gap-1.5">
//               {formData.activities?.map((act, i) => (
//                 <span
//                   key={i}
//                   className="px-2.5 py-1 bg-slate-900 text-primary border border-primary/30 rounded-md text-xs flex items-center gap-1.5"
//                 >
//                   {act}
//                   <button
//                     type="button"
//                     onClick={() => handleRemoveActivity(i)}
//                     className="text-slate-400 hover:text-white"
//                   >
//                     ×
//                   </button>
//                 </span>
//               ))}
//             </div>
//           </div>
//         </div>

//         {/* Step 3: Géolocalisation & Précision Géographique */}
//         <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-lg space-y-4">
//           <div className="flex items-center justify-between border-b border-slate-700 pb-3">
//             <div className="flex items-center gap-2 text-white font-bold text-sm">
//               <MapPin className="w-4 h-4 text-accent" />
//               <span>3. Implantation Territoriale & Rigueur Géographique</span>
//             </div>
//           </div>

//           {/* Precision Selector */}
//           <div>
//             <label className="block text-xs font-semibold text-slate-300 mb-1">
//               Niveau de précision géographique *
//             </label>
//             <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
//               {[
//                 {
//                   id: "exact_address" as GeographicPrecision,
//                   title: "Adresse exacte",
//                   desc: "Coordonnées GPS porte-à-porte vérifiées",
//                 },
//                 {
//                   id: "approximate_locality" as GeographicPrecision,
//                   title: "Localité / Quartier",
//                   desc: "Rue, zone ou délégation approximative",
//                 },
//                 {
//                   id: "governorate_centroid" as GeographicPrecision,
//                   title: "Gouvernorat seul",
//                   desc: "Seule la région est connue (GPS exact vide)",
//                 },
//                 {
//                   id: "unknown" as GeographicPrecision,
//                   title: "Inconnu",
//                   desc: "Aucune donnée géographique précise",
//                 },
//               ].map((lvl) => (
//                 <button
//                   key={lvl.id}
//                   type="button"
//                   onClick={() => handleGeoPrecisionChange(lvl.id)}
//                   className={`p-3 rounded-xl border text-left transition-all ${
//                     formData.geoPrecision === lvl.id
//                       ? "bg-slate-900 border-primary text-white shadow"
//                       : "bg-slate-950/60 border-slate-700/60 text-slate-400 hover:text-slate-200"
//                   }`}
//                 >
//                   <div className="font-bold text-xs">{lvl.title}</div>
//                   <div className="text-[10px] text-slate-400 mt-0.5">
//                     {lvl.desc}
//                   </div>
//                 </button>
//               ))}
//             </div>
//             {formErrors.geoPrecision && (
//               <span className="text-rose-400 text-[11px] mt-1 block">
//                 {formErrors.geoPrecision}
//               </span>
//             )}
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
//             <div>
//               <label className="block text-xs font-semibold text-slate-300 mb-1">
//                 Gouvernorat *
//               </label>
//               <select
//                 value={formData. }
//                 onChange={(e) =>
//                   handleGovernorateChange(e.target.value as  )
//                 }
//                 className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
//               >
//                 {GOVERNORATES.map((g) => (
//                   <option key={g.name} value={g.name}>
//                     {g.name} ({g.region})
//                   </option>
//                 ))}
//               </select>
//             </div>

//             <div>
//               <label className="block text-xs font-semibold text-slate-300 mb-1">
//                 Délégation
//               </label>
//               <input
//                 type="text"
//                 placeholder="Ex: La Marsa, Bab Souika, Sfax Sud..."
//                 value={formData.delegation}
//                 onChange={(e) =>
//                   setFormData({ ...formData, delegation: e.target.value })
//                 }
//                 className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
//               />
//             </div>

//             <div>
//               <label className="block text-xs font-semibold text-slate-300 mb-1">
//                 Localité / Ville
//               </label>
//               <input
//                 type="text"
//                 placeholder="Ex: Médina, Zone Industrielle, Centre Ville..."
//                 value={formData.locality}
//                 onChange={(e) =>
//                   setFormData({ ...formData, locality: e.target.value })
//                 }
//                 className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
//               />
//             </div>
//           </div>

//           <div>
//             <label className="block text-xs font-semibold text-slate-300 mb-1">
//               Adresse postale physique
//             </label>
//             <input
//               type="text"
//               placeholder="Numéro, rue, quartier, code postal..."
//               value={formData.adresse}
//               onChange={(e) =>
//                 setFormData({ ...formData, adresse: e.target.value })
//               }
//               className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
//             />
//           </div>

//           {/* Coordinates input: only active for exact or approximate */}
//           {formData.geoPrecision !== "governorate_centroid" &&
//           formData.geoPrecision !== "unknown" ? (
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 bg-slate-900/60 p-4 rounded-xl border border-slate-700/60">
//               <div>
//                 <label className="block text-xs font-semibold text-slate-300 mb-1">
//                   Latitude GPS mesurée (ex: 36.8065)
//                 </label>
//                 <input
//                   type="number"
//                   step="unknown"
//                   placeholder="36.8065"
//                   value={formData.latitude ?? ""}
//                   onChange={(e) =>
//                     setFormData({
//                       ...formData,
//                       latitude: e.target.value
//                         ? parseFloat(e.target.value)
//                         : undefined,
//                     })
//                   }
//                   className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-accent font-mono focus:outline-none focus:border-primary"
//                 />
//               </div>

//               <div>
//                 <label className="block text-xs font-semibold text-slate-300 mb-1">
//                   Longitude GPS mesurée (ex: 10.1815)
//                 </label>
//                 <input
//                   type="number"
//                   step="unknown"
//                   placeholder="10.1815"
//                   value={formData.longitude ?? ""}
//                   onChange={(e) =>
//                     setFormData({
//                       ...formData,
//                       longitude: e.target.value
//                         ? parseFloat(e.target.value)
//                         : undefined,
//                     })
//                   }
//                   className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-xs text-accent font-mono focus:outline-none focus:border-primary"
//                 />
//               </div>
//             </div>
//           ) : (
//             <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-700/60 text-xs text-slate-400 flex items-center gap-2">
//               <Info className="w-4 h-4 text-primary shrink-0" />
//               <span>
//                 Conformément à la déontologie, les coordonnées exactes sont
//                 laissées vides pour le niveau{" "}
//                 <strong className="text-white">
//                   "{formData.geoPrecision}"
//                 </strong>{" "}
//                 afin de ne pas fausser la géolocalisation.
//               </span>
//             </div>
//           )}
//         </div>

//         {/* Step 4: Sources & Traçabilité */}
//         <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-6 shadow-lg space-y-4">
//           <div className="flex items-center gap-2 text-white font-bold text-sm border-b border-slate-700 pb-3">
//             <FileCheck className="w-4 h-4 text-indigo-400" />
//             <span>4. Sources & Traçabilité</span>
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//             <div>
//               <label className="block text-xs font-semibold text-slate-300 mb-1">
//                 URL de référence (Preuve web)
//               </label>
//               <input
//                 type="text"
//                 placeholder="https://culture.gov.tn/decision/..."
//                 value={formData.sourceUrl}
//                 onChange={(e) =>
//                   setFormData({ ...formData, sourceUrl: e.target.value })
//                 }
//                 className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
//               />
//             </div>

//             <div>
//               <label className="block text-xs font-semibold text-slate-300 mb-1">
//                 Référence documentaire officielle (JORT, Arrêté, Décret)
//               </label>
//               <input
//                 type="text"
//                 placeholder="Ex: JORT n°45 du 12 juin 2021 ou RNE n°12345"
//                 value={formData.sourceReference}
//                 onChange={(e) =>
//                   setFormData({ ...formData, sourceReference: e.target.value })
//                 }
//                 className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
//               />
//             </div>
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//             <div>
//               <label className="block text-xs font-semibold text-slate-300 mb-1">
//                 Niveau de confiance
//               </label>
//               <select
//                 value={formData.confidenceLevel}
//                 onChange={(e) =>
//                   setFormData({
//                     ...formData,
//                     confidenceLevel: e.target.value as ConfidenceLevel,
//                   })
//                 }
//                 className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
//               >
//                 <option value="Vérifié sur le terrain">
//                   Vérifié sur le terrain
//                 </option>
//                 <option value="Élevé">
//                   Élevé (Source documentaire certifiée)
//                 </option>
//                 <option value="Moyen">Moyen (Annuaire / Média)</option>
//                 <option value="Faible">Faible (Déclaration spontanée)</option>
//               </select>
//             </div>

//             <div>
//               <label className="block text-xs font-semibold text-slate-300 mb-1">
//                 Nom de l'enquêteur / Source
//               </label>
//               <input
//                 type="text"
//                 value={contributorName}
//                 onChange={(e) => setContributorName(e.target.value)}
//                 className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-primary"
//               />
//             </div>
//           </div>
//         </div>

//         {/* Submit Bar */}
//         <div className="flex items-center justify-between pt-2">
//           <button
//             type="button"
//             onClick={handleResetForm}
//             className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-colors"
//           >
//             Réinitialiser
//           </button>

//           <button
//             type="submit"
//             className="px-6 py-2.5 bg-primary hover:bg-primary text-white rounded-xl text-xs font-bold flex items-center gap-2 shadow-lg transition-all hover:shadow-primary/20"
//           >
//             <Save className="w-4 h-4" />
//             Enregistrer dans le référentiel
//           </button>
//         </div>
//       </form>
//     </div>
//   );
// };
