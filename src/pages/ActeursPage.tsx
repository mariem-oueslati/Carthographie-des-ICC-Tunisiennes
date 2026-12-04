import React, { useState, useMemo } from "react";
import { useApp } from "../context/AppContext";

import { exportActeursToCSV, exportActeursToExcel } from "../lib/exportUtils";
import {
  canonicalizeIccValue,
  extractCreationYear,
  getCanonicalIccValues,
  ICC_COLUMN_OPTIONS,
  ICC_CREATION_YEAR_OPTIONS,
  splitIccValues,
  type IccFilterColumn,
  getSecteurCouleur,
} from "../models/iccColumnOptions";
import {
  Search,
  Plus,
  Download,
  FileSpreadsheet,
  Eye,
  Trash2,
  ArrowUpDown,
  Building2,
  // ExternalLink,
  AlertCircle,
} from "lucide-react";

interface MultiSelectFilterProps {
  id: string;
  label: string;
  options: string[];
  selected: string[];
  isOpen: boolean;
  onToggle: (id: string) => void;
  onChange: (value: string, checked: boolean) => void;
}

const acteurColumns = [
  { key: "nom_officiel", label: "Nom Officiel" },
  { key: "type_acteur", label: "Type d'Acteur" },
  { key: "nature_juridique", label: "Nature Juridique" },
  { key: "date_creation", label: "Date de Création" },
  { key: "produit_service", label: "Produit/Service" },
  { key: "taille", label: "Taille" },
  { key: "secteur_icc", label: "Secteur ICC" },
  { key: "modele_eco", label: "Modèle Économique" },
  { key: "cible", label: "Cible" },
  { key: "perimetre_marche", label: "Périmètre de Marché" },
  { key: "adresse", label: "Adresse" },
  { key: "email", label: "Email" },
  { key: "sources", label: "Sources" },
] as const;

type ActeurColumn = (typeof acteurColumns)[number]["key"];
type ActeurFilterColumn = IccFilterColumn | "date_creation";

export const MultiSelectFilter: React.FC<MultiSelectFilterProps> = ({
  id,
  label,
  options,
  selected,
  isOpen,
  onToggle,
  onChange,
}) => {
  return (
    <details open={isOpen} className="relative">
      <summary
        onClick={(event) => {
          event.preventDefault();
          onToggle(isOpen ? "" : id);
        }}
        className="cursor-pointer list-none rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200"
      >
        {label}

        {selected.length > 0 && (
          <span className="ml-2 rounded-full bg-blue-100 px-2 py-0.5 text-xs text-blue-900">
            {selected.length}
          </span>
        )}

        <span className="ml-2">{isOpen ? "▴" : "▾"}</span>
      </summary>

      <div className="absolute left-0 z-50 mt-2 max-h-64 min-w-56 overflow-y-auto rounded-lg border border-slate-700 bg-slate-900 p-3 shadow-xl">
        {options.map((option) => (
          <label
            key={option}
            className="flex cursor-pointer items-center gap-2 py-1.5 text-xs text-slate-200 hover:text-white"
          >
            <input
              type="checkbox"
              checked={selected.includes(option)}
              onChange={(event) => onChange(option, event.target.checked)}
              className="accent-blue-500"
            />
            <span>{option}</span>
          </label>
        ))}

        {options.length === 0 && (
          <p className="text-xs text-slate-400">Aucune valeur disponible</p>
        )}
      </div>
    </details>
  );
};

export const ActeursPage: React.FC = () => {
  const [openFilter, setOpenFilter] = useState<string | null>(null);
  const {
    filteredActeurs,
    deleteActeur,
    setSelectedActeurForDetail,
    setActiveTab,
    loading,
    acteurLoadError,
    refreshData,
  } = useApp();

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  type ActeurFilters = Record<ActeurFilterColumn, string[]>;

  const [filters, setFilters] = useState<ActeurFilters>({
    secteur_icc: [],
    type_acteur: [],
    nature_juridique: [],
    date_creation: [],
    produit_service: [],
    taille: [],
    modele_eco: [],
    cible: [],
    perimetre_marche: [],
  });
  // Sorting
  const [sortField, setSortField] = useState<ActeurColumn>("nom_officiel");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");

  // Delete modal state
  const [acteurToDelete, setActeurToDelete] = useState<
    (typeof filteredActeurs)[number] | null
  >(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 12;

  const updateFilter = (
    column: ActeurFilterColumn,
    value: string,
    checked: boolean,
  ) => {
    setFilters((previous) => ({
      ...previous,
      [column]: checked
        ? previous[column].includes(value)
          ? previous[column]
          : [...previous[column], value]
        : previous[column].filter((item) => item !== value),
    }));

    setCurrentPage(1);
  };

  // Filtered & Sorted acteurs
  const processedActeurs = useMemo(() => {
    let result = [...filteredActeurs];

    // 1. Recherche générale
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();

      result = result.filter((acteur) =>
        acteurColumns.some(({ key }) =>
          String(acteur[key] ?? "")
            .toLowerCase()
            .includes(q),
        ),
      );
    }

    // 3. Colonnes contenant plusieurs valeurs
    const multiValueColumns: IccFilterColumn[] = [
      "secteur_icc",
      "produit_service",
      "modele_eco",
      "cible",
      "perimetre_marche",
    ];

    result = result.filter((acteur) => {
      return (Object.keys(filters) as ActeurFilterColumn[]).every((column) => {
        const selected = filters[column];

        if (selected.length === 0) return true;

        if (column === "date_creation") {
          const year = extractCreationYear(acteur.date_creation);
          const canonicalYear = canonicalizeIccValue(
            year,
            ICC_CREATION_YEAR_OPTIONS,
          );
          return selected.includes(canonicalYear);
        }

        const value = acteur[column];
        const acteurValues = getCanonicalIccValues(
          value,
          ICC_COLUMN_OPTIONS[column as IccFilterColumn],
          multiValueColumns.includes(column as IccFilterColumn),
        );
        return acteurValues.some((item) => selected.includes(item));
      });
    });

    // 5. Tri
    result.sort((a, b) => {
      const comparison = String(a[sortField] ?? "").localeCompare(
        String(b[sortField] ?? ""),
        "fr",
        { numeric: true, sensitivity: "base" },
      );

      return sortOrder === "asc" ? comparison : -comparison;
    });

    return result;
  }, [filteredActeurs, searchQuery, filters, sortField, sortOrder]);

  const totalPages = Math.ceil(processedActeurs.length / pageSize) || 1;
  const currentActeurs = processedActeurs.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("asc");
    }
  };

  const resetFilters = () => {
    setSearchQuery("");
    setOpenFilter(null);

    setFilters({
      secteur_icc: [],
      type_acteur: [],
      nature_juridique: [],
      date_creation: [],
      produit_service: [],
      taille: [],
      modele_eco: [],
      cible: [],
      perimetre_marche: [],
    });

    setCurrentPage(1);
  };

  const renderFilter = (column: IccFilterColumn, label: string) => {
    return (
      <MultiSelectFilter
        id={column}
        label={label}
        options={[...ICC_COLUMN_OPTIONS[column]]}
        selected={filters[column]}
        isOpen={openFilter === column}
        onToggle={(id) => setOpenFilter(id || null)}
        onChange={(value, checked) => updateFilter(column, value, checked)}
      />
    );
  };

  const handleConfirmDelete = async () => {
    if (acteurToDelete) {
      await deleteActeur(acteurToDelete.id);
      setActeurToDelete(null);
    }
  };

  const handleExportCSV = () => {
    exportActeursToCSV(
      processedActeurs,
      `acteurs_icc_tunisie_${new Date().toISOString().substring(0, 10)}.csv`,
    );
  };

  const handleExportExcel = () => {
    exportActeursToExcel(
      processedActeurs,
      `acteurs_icc_tunisie_${new Date().toISOString().substring(0, 10)}.xlsx`,
    );
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white tracking-tight flex items-center gap-2">
            <Building2 className="w-6 h-6 text-primary" />
            Répertoire des Acteurs ICC
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleExportCSV}
            className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
          >
            <Download className="w-4 h-4 text-slate-400" />
            CSV
          </button>
          <button
            onClick={handleExportExcel}
            className="px-3 py-2 bg-accent hover:bg-emerald-900/80 text-white border-accent/40 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <FileSpreadsheet className="w-4 h-4" />
            Excel (.xlsx)
          </button>
          <button
            onClick={() => setActiveTab("collect")}
            className="px-4 py-2 bg-primary hover:bg-accent3 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shadow-md"
          >
            <Plus className="w-4 h-4" />
            Nouvel Acteur
          </button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-5">
          {/* Search */}
          <div className="relative xl:col-span-2">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              aria-label="Recherche dans les colonnes ICC"
              placeholder="Rechercher dans les colonnes ICC..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-primary"
            />
          </div>

          {/* secteur_icc */}
          {renderFilter("secteur_icc", "Secteur(s) d'Activité")}

          {/* Org Type */}
          {renderFilter("type_acteur", "Type")}

          {/* Legal nature */}
          {renderFilter("nature_juridique", "Nature juridique")}

          <div>
            <MultiSelectFilter
              id="date_creation"
              label="Date de création (année)"
              options={ICC_CREATION_YEAR_OPTIONS}
              selected={filters.date_creation}
              isOpen={openFilter === "date_creation"}
              onToggle={(id) => setOpenFilter(id || null)}
              onChange={(value, checked) =>
                updateFilter("date_creation", value, checked)
              }
            />
          </div>

          {/* Produit/Service */}
          {renderFilter("produit_service", "Produit(s) et/ou Service(s)")}

          {/* Taille */}
          {renderFilter("taille", "Taille de l'organisation")}

          {/* Modèle économique */}
          {renderFilter("modele_eco", "Modèle économique")}

          {/* Public cible */}
          {renderFilter("cible", "Public cible et/ou client")}

          {/* Périmètre du marché */}
          {renderFilter("perimetre_marche", "Périmètre du marché")}

          <div className="flex flex-wrap right">
            <button
              type="button"
              onClick={resetFilters}
              className=" rounded-lg px-4 py-2 text-xs bg-primary text-white hover:bg-accent3"
            >
              Effacer les filtres
            </button>
          </div>
        </div>
      </div>

      {/* Main Table */}
      {acteurLoadError && (
        <div className="rounded-xl border border-rose-700 bg-rose-950/50 p-4 text-xs text-rose-200 flex items-center justify-between gap-4">
          <span>Erreur Supabase : {acteurLoadError}</span>
          <button onClick={() => void refreshData()} className="underline">
            Réessayer
          </button>
        </div>
      )}
      {loading && (
        <p className="text-xs text-slate-400">Chargement des acteurs…</p>
      )}
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[2400px] text-left text-xs text-slate-300">
            <thead className="bg-slate-900/90 text-[11px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-700">
              <tr>
                {acteurColumns.map(({ key, label }) => (
                  <th
                    key={key}
                    scope="col"
                    aria-sort={
                      sortField === key
                        ? sortOrder === "asc"
                          ? "ascending"
                          : "descending"
                        : "none"
                    }
                    onClick={() => toggleSort(key)}
                    className="py-3 px-4 cursor-pointer hover:text-white"
                  >
                    <span className="flex items-center gap-1.5">
                      {label}
                      <ArrowUpDown className="w-3 h-3 shrink-0" />
                    </span>
                  </th>
                ))}
                <th className="py-3 px-4 text-right">actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/50">
              {currentActeurs.length > 0 ? (
                currentActeurs.map((acteur) => {
                  return (
                    <tr
                      key={acteur.id}
                      className="hover:bg-slate-700/40 transition-colors"
                      onClick={() => setSelectedActeurForDetail(acteur)}
                    >
                      {acteurColumns.map(({ key }) => {
                        const value = acteur[key];
                        const sourceEstUnLien =
                          key === "sources" &&
                          typeof value === "string" &&
                          /^https?:\/\//i.test(value);

                        return (
                          <td
                            key={key}
                            className="max-w-72 px-4 py-3.5 text-slate-300"
                            title={value || undefined}
                            onClick={(event) => {
                              if (key === "sources" || key === "email") {
                                event.stopPropagation();
                              }
                            }}
                          >
                            {sourceEstUnLien ? (
                              <a
                                href={value}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex max-w-72 items-center gap-1 truncate text-accent hover:underline"
                              >
                                {/* <ExternalLink className="h-3 w-3 shrink-0" /> */}
                                <span className="truncate">{value}</span>
                              </a>
                            ) : key === "email" && value ? (
                              <a
                                href={`mailto:${value}`}
                                className="truncate text-primary hover:underline"
                              >
                                {value}
                              </a>
                            ) : key === "secteur_icc" && value ? (
                              <div className="flex max-w-72 flex-wrap gap-1">
                                {splitIccValues(value).map((secteur, index) => {
                                  const couleur = getSecteurCouleur(secteur);

                                  return (
                                    <span
                                      key={`${secteur}-${index}`}
                                      className="inline-flex rounded border px-2 py-1 font-semibold"
                                      style={{
                                        backgroundColor: `${couleur}1A`,
                                        borderColor: `${couleur}66`,
                                        color: couleur,
                                      }}
                                    >
                                      {secteur}
                                    </span>
                                  );
                                })}
                              </div>
                            ) : key === "nom_officiel" ? (
                              <span className="block max-w-72 whitespace-normal wrap-break-words">
                                <span className="font-semibold text-white">
                                  {value || "—"}
                                </span>

                                {acteur.accronyme?.trim() && (
                                  <span className="ml-1 text-slate-400">
                                    ({acteur.accronyme.trim()})
                                  </span>
                                )}
                              </span>
                            ) : (
                              <span className="block max-w-72 whitespace-normal wrap-break-words">
                                {value || "—"}
                              </span>
                            )}
                          </td>
                        );
                      })}

                      {/* Actions */}
                      <td
                        className="py-3.5 px-4 text-right"
                        onClick={(event) => event.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedActeurForDetail(acteur)}
                            className="p-1.5 rounded-lg text-slate-300 hover:text-primary hover:bg-slate-700 transition-colors"
                            title="Consulter le profil"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setActeurToDelete(acteur)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-950/40 transition-colors"
                            title="Supprimer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={acteurColumns.length + 1}
                    className="py-12 text-center text-slate-400"
                  >
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 text-slate-500" />
                    Aucun acteur ne correspond aux critères de recherche.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        <div className="p-4 bg-slate-900/60 border-t border-slate-700/60 flex items-center justify-between text-xs text-slate-400">
          <div>
            Affichage de{" "}
            <span className="font-bold text-white">
              {currentActeurs.length}
            </span>{" "}
            sur{" "}
            <span className="font-bold text-white">
              {processedActeurs.length}
            </span>{" "}
            acteurs
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 rounded bg-secondary disabled:opacity-40 text-white font-medium"
            >
              Précédent
            </button>
            <span className="px-2">
              Page {currentPage} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 rounded bg-secondary disabled:opacity-40 text-white font-medium"
            >
              Suivant
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {acteurToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <AlertCircle className="w-6 h-6" />
              <h3 className="text-lg font-bold text-white">
                Confirmer la suppression
              </h3>
            </div>
            <p className="text-xs text-slate-300">
              Êtes-vous sûr de vouloir supprimer l'acteur{" "}
              <strong className="text-white">
                {acteurToDelete.nom_officiel}
              </strong>{" "}
              ? Cette action retirera définitivement cette fiche de la base de
              données.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setActeurToDelete(null)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-semibold"
              >
                Annuler
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg text-xs font-bold"
              >
                Supprimer définitivement
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
