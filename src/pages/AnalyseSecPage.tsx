import React, { useMemo, useState } from "react";
import {
  BookOpen,
  Building2,
  CalendarDays,
  Camera,
  Clapperboard,
  ChevronRight,
  Drama,
  Gamepad2,
  Hammer,
  Landmark,
  Layers,
  Laptop,
  Megaphone,
  MapPin,
  Music2,
  Newspaper,
  Palette,
  PersonStanding,
  RefreshCw,
  Search,
  Shirt,
  Sparkles,
  Theater,
  type LucideIcon,
} from "lucide-react";
import type { EChartsOption } from "echarts";
import { EChartWrapper } from "../components/EChartWrapper";
import { useApp } from "../context/AppContext";
import {
  AUTRE,
  ICC_COLUMN_OPTIONS,
  canonicalizeIccValue,
  getCanonicalIccValues,
  getSecteurCouleur,
  normalizeIccOption,
  splitIccValues,
  type IccFilterColumn,
} from "../models/iccColumnOptions";
import type { HostedIccActeur } from "../services/iccService";
import { parsePostgisPoint } from "../services/postgisLocation";

const PAGE_SIZE = 10;
const TOP_N = 7;
const OTHERS_LABEL = "Autres catégories";

// Theme colors: each chart uses shades of a single color
const TYPE_THEME = "#910033";
const MODEL_THEME = "#5539b2";

type CategoryCount = { name: string; value: number };

const SECTOR_ICONS: Record<string, LucideIcon> = {
  "Architecture et Urbanisme": Building2,
  Artisanat: Hammer,
  "Arts numériques": Laptop,
  "Arts du Spectacle": Theater,
  "Beaux-arts": Palette,
  "Cinéma et Audiovisuel": Clapperboard,
  Communication: Megaphone,
  "Danse et Art Vivant": PersonStanding,
  "Événementiel culturel": CalendarDays,
  "Jeux vidéos / numérique créatif": Gamepad2,
  "Livre/Edition": BookOpen,
  Médias: Newspaper,
  Mode: Shirt,
  Musique: Music2,
  Patrimoine: Landmark,
  Photographie: Camera,
  Publicité: Megaphone,
  Théâtre: Drama,
  Autre: Sparkles,
};

const getCategories = (
  value: string | null | undefined,
  options: readonly string[],
  multiValue = false,
) => {
  const rawValues = multiValue
    ? splitIccValues(value)
    : value?.trim()
      ? [value]
      : [];
  if (rawValues.length === 0) {
    const unspecified = options.find((option) =>
      ["non renseigné", "non spécifié"].includes(normalizeIccOption(option)),
    );
    return unspecified ? [unspecified] : [];
  }

  return [
    ...new Set(
      rawValues.map((rawValue) => {
        const canonical = canonicalizeIccValue(rawValue, options);
        if (options.includes(canonical)) return canonical;

        const other = options.find(
          (option) => normalizeIccOption(option) === normalizeIccOption(AUTRE),
        );
        if (other) return other;

        return (
          options.find((option) =>
            ["non renseigné", "non spécifié"].includes(
              normalizeIccOption(option),
            ),
          ) ?? canonical
        );
      }),
    ),
  ];
};

const countCategories = (
  acteurs: HostedIccActeur[],
  column: IccFilterColumn,
  multiValue = false,
): CategoryCount[] => {
  const options = ICC_COLUMN_OPTIONS[column] as readonly string[];
  const counts = new Map(options.map((option) => [option, 0]));

  acteurs.forEach((acteur) => {
    const value = acteur[column];
    getCategories(
      typeof value === "string" ? value : null,
      options,
      multiValue,
    ).forEach((category) => {
      if (counts.has(category)) {
        counts.set(category, (counts.get(category) ?? 0) + 1);
      }
    });
  });

  return options
    .map((name) => ({ name, value: counts.get(name) ?? 0 }))
    .filter(({ value }) => value > 0)
    .sort((a, b) => b.value - a.value);
};

const normalize = (value: string | null | undefined) =>
  (value ?? "")
    .trim()
    .toLocaleLowerCase("fr")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

// Blend two #rrggbb colors (t = 0 gives `from`, t = 1 gives `to`)
const mixColors = (from: string, to: string, t: number) => {
  const a = parseInt(from.slice(1), 16);
  const b = parseInt(to.slice(1), 16);
  const channel = (shift: number) =>
    Math.round(((a >> shift) & 255) * (1 - t) + ((b >> shift) & 255) * t);
  return `#${[16, 8, 0]
    .map((shift) => channel(shift).toString(16).padStart(2, "0"))
    .join("")}`;
};

// Darkest shade for the biggest category, lighter tints for the smaller ones
const shadeFor = (base: string, index: number, count: number) =>
  mixColors(base, "#ffffff", count <= 1 ? 0 : (index / (count - 1)) * 0.6);

const makeBarChart = (
  entries: CategoryCount[],
  themeColor: string,
): EChartsOption => {
  const displayed = entries.slice(0, TOP_N);
  const remaining = entries
    .slice(TOP_N)
    .reduce((total, entry) => total + entry.value, 0);
  const rows =
    remaining > 0
      ? [...displayed, { name: OTHERS_LABEL, value: remaining }]
      : displayed;
  const total = entries.reduce((sum, entry) => sum + entry.value, 0);
  const shadedCount = displayed.length;

  return {
    backgroundColor: "transparent",
    animationDuration: 350,
    grid: { left: 6, right: 38, top: 12, bottom: 12, containLabel: true },
    tooltip: {
      trigger: "item",
      backgroundColor: "#ffffff",
      borderColor: "#e7e3e9",
      textStyle: { color: "#24212a", fontSize: 12 },
      formatter: (params) => {
        if (!params || typeof params !== "object") return "";
        const item = params as { name?: string; value?: number };
        const value = Number(item.value ?? 0);
        const share = total ? Math.round((value / total) * 100) : 0;
        return `${item.name ?? ""}<br/><b>${value}</b> acteur${value > 1 ? "s" : ""} (${share} %)`;
      },
    },
    xAxis: {
      type: "value",
      min: 0,
      minInterval: 1,
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { color: "#8a8490", fontSize: 10 },
      splitLine: { lineStyle: { color: "#f0edf2", type: "dashed" } },
    },
    yAxis: {
      type: "category",
      inverse: true,
      data: rows.map(({ name }) => name),
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: {
        color: "#3f3945",
        fontSize: 11,
        width: 150,
        overflow: "truncate",
      },
    },
    series: [
      {
        type: "bar",
        barMaxWidth: 20,
        showBackground: true,
        backgroundStyle: { color: "#f5f3f6", borderRadius: [0, 5, 5, 0] },
        data: rows.map(({ name, value }, index) => ({
          name,
          value,
          itemStyle: {
            color:
              name === OTHERS_LABEL
                ? "#a1a1aa"
                : shadeFor(themeColor, index, shadedCount),
            borderRadius: [0, 6, 6, 0],
          },
        })),
        label: {
          show: true,
          position: "right",
          color: "#24212a",
          fontSize: 11,
          fontWeight: 600,
        },
      },
    ],
  };
};

const hasAddress = (acteur: HostedIccActeur) => Boolean(acteur.adresse?.trim());

const hasLocation = (acteur: HostedIccActeur) =>
  parsePostgisPoint(acteur.location) !== null;

export const AnalyseSecPage: React.FC = () => {
  const {
    filteredActeurs,
    setSelectedActeurForDetail,
    loading,
    acteurLoadError,
    refreshData,
  } = useApp();

  const secteurs = ICC_COLUMN_OPTIONS.secteur_icc;
  const [selectedSecteurName, setSelectedSecteurName] = useState<string>(
    secteurs[0] ?? "",
  );
  const [listQuery, setListQuery] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const selectSecteur = (name: string) => {
    setSelectedSecteurName(name);
    setListQuery("");
    setVisibleCount(PAGE_SIZE);
  };

  const allSecteursSummary = useMemo(
    () =>
      secteurs.map((secteur) => {
        const inSecteur = filteredActeurs.filter((acteur) =>
          getCategories(
            acteur.secteur_icc,
            ICC_COLUMN_OPTIONS.secteur_icc,
            true,
          ).includes(secteur),
        );
        const dominantType = countCategories(inSecteur, "type_acteur")[0];

        return {
          name: secteur,
          color: getSecteurCouleur(secteur),
          count: inSecteur.length,
          dominantType: dominantType?.name ?? "—",
          share: filteredActeurs.length
            ? (inSecteur.length / filteredActeurs.length) * 100
            : 0,
        };
      }),
    [filteredActeurs, secteurs],
  );

  const selectedSummary = allSecteursSummary.find(
    (summary) => summary.name === selectedSecteurName,
  );
  const selectedSecteurColor =
    selectedSummary?.color ?? getSecteurCouleur(selectedSecteurName);
  const SelectedSectorIcon = SECTOR_ICONS[selectedSecteurName.trim()] ?? Layers;

  const acteursBySecteur = useMemo(
    () =>
      filteredActeurs.filter((acteur) =>
        getCategories(
          acteur.secteur_icc,
          ICC_COLUMN_OPTIONS.secteur_icc,
          true,
        ).includes(selectedSecteurName),
      ),
    [filteredActeurs, selectedSecteurName],
  );

  const actorTypeEntries = useMemo(
    () => countCategories(acteursBySecteur, "type_acteur"),
    [acteursBySecteur],
  );
  const modelEntries = useMemo(
    () => countCategories(acteursBySecteur, "modele_eco", true),
    [acteursBySecteur],
  );
  const actorTypeChart = useMemo(
    () => makeBarChart(actorTypeEntries, TYPE_THEME),
    [actorTypeEntries],
  );
  const modelChart = useMemo(
    () => makeBarChart(modelEntries, MODEL_THEME),
    [modelEntries],
  );

  const secteurStats = useMemo(() => {
    const withAddress = acteursBySecteur.filter(hasAddress).length;
    const mapped = acteursBySecteur.filter(hasLocation).length;

    return { total: acteursBySecteur.length, withAddress, mapped };
  }, [acteursBySecteur]);

  const listedActeurs = useMemo(() => {
    const query = normalize(listQuery);
    if (!query) return acteursBySecteur;

    return acteursBySecteur.filter((acteur) =>
      [
        acteur.nom_officiel,
        acteur.accronyme,
        acteur.type_acteur,
        acteur.adresse,
        acteur.produit_service,
      ]
        .map(normalize)
        .some((value) => value.includes(query)),
    );
  }, [acteursBySecteur, listQuery]);

  const shownActeurs = listedActeurs.slice(0, visibleCount);
  const focusRing =
    "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

  return (
    <main className="w-full space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
        <div
          className="pointer-events-none absolute -right-14 -top-20 h-64 w-64 rounded-full opacity-10 blur-3xl"
          style={{ backgroundColor: "#910033" }}
        />
        <div className="relative grid items-center gap-6 sm:grid-cols-[minmax(0,1fr)_13rem]">
          <div className="max-w-3xl">
            <h1 className="text-2xl font-black leading-tight tracking-tight text-slate-950 sm:text-3xl lg:text-4xl">
              Les secteurs ICC
              <span className="block text-primary">en perspective</span>
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base">
              Découvrez les acteurs, les formes d’organisation et les modèles
              économiques qui composent les industries culturelles et créatives
              tunisiennes.
            </p>
          </div>
        </div>
      </header>

      {acteurLoadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <span>
            Les données ICC n’ont pas pu être chargées : {acteurLoadError}
          </span>
          <button
            type="button"
            onClick={() => void refreshData()}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-white px-3 py-2 font-semibold hover:bg-rose-100"
          >
            <RefreshCw className="h-4 w-4" />
            Réessayer
          </button>
        </div>
      )}

      {/* The row height follows the taller column; both columns stretch to fill it */}
      <div className="grid items-stretch gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <nav
          aria-label="Explorer les secteurs ICC"
          className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <div className="mb-3 px-2">
            <h2 className="text-sm font-bold text-slate-900">
              Explorer les secteurs
            </h2>
          </div>
          <ul className="flex flex-1 flex-col gap-1">
            {allSecteursSummary.map((secteur) => {
              const selected = secteur.name === selectedSecteurName;
              const Icon = SECTOR_ICONS[secteur.name.trim()] ?? Layers;
              return (
                <li key={secteur.name} className="flex flex-1">
                  <button
                    type="button"
                    onClick={() => selectSecteur(secteur.name)}
                    aria-pressed={selected}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition ${focusRing} ${
                      selected
                        ? "bg-primary/6 text-primary"
                        : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                    }`}
                  >
                    <Icon
                      className="h-4 w-4 shrink-0"
                      style={{
                        color: selected ? "var(--primary)" : undefined,
                      }}
                    />
                    <span className="min-w-0 flex-1 text-sm font-medium leading-5">
                      {secteur.name.trim()}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="flex min-w-0 flex-col">
          <section
            className="flex flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
            style={{ borderTop: `4px solid ${selectedSecteurColor}` }}
          >
            <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:p-7">
              <div className="flex min-w-0 items-center gap-4">
                <span
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
                  style={{
                    color: selectedSecteurColor,
                    backgroundColor: `${selectedSecteurColor}15`,
                  }}
                >
                  <SelectedSectorIcon className="h-6 w-6" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Filière sélectionnée
                  </p>
                  <h2 className="mt-1 truncate text-xl font-black text-slate-900 sm:text-2xl">
                    {selectedSecteurName.trim()}
                  </h2>
                </div>
              </div>
              <div className="text-right">
                <p className="text-3xl font-black tabular-nums text-slate-900">
                  {secteurStats.total}
                </p>
                <p className="text-xs text-slate-500">
                  acteur{secteurStats.total > 1 ? "s" : ""} répertorié
                  {secteurStats.total > 1 ? "s" : ""}
                </p>
              </div>
            </div>

            <div className="grid flex-1 grid-cols-1 gap-4 border-t border-slate-100 bg-slate-50/70 p-4 sm:p-5 xl:grid-cols-2">
              {[
                {
                  title: "Types d’acteurs",
                  subtitle: "Formes d’organisation référencées",
                  icon: Building2,
                  accent: TYPE_THEME,
                  entries: actorTypeEntries,
                  chart: actorTypeChart,
                  emptyText: "Aucun type d’acteur renseigné pour ce secteur.",
                },
                {
                  title: "Modèles économiques",
                  subtitle: "Sources de revenus et de financement déclarées",
                  icon: Layers,
                  accent: MODEL_THEME,
                  entries: modelEntries,
                  chart: modelChart,
                  emptyText:
                    "Aucun modèle économique renseigné pour ce secteur.",
                },
              ].map((item) => (
                <article
                  key={item.title}
                  className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
                >
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                        style={{
                          color: item.accent,
                          backgroundColor: `${item.accent}12`,
                        }}
                      >
                        <item.icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900">
                          {item.title}
                        </h3>
                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          {item.subtitle}
                        </p>
                      </div>
                    </div>
                  </div>
                  {item.entries.length === 0 ? (
                    <p className="flex h-64 items-center justify-center rounded-xl bg-slate-50 px-4 text-center text-sm text-slate-500">
                      {item.emptyText}
                    </p>
                  ) : (
                    <EChartWrapper
                      option={item.chart}
                      style={{
                        height: `${Math.min(340, Math.max(230, item.entries.length * 34 + 48))}px`,
                      }}
                    />
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>
      </div>

      {/* Actors: full width of the page */}
      <section className="w-full rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Acteurs de la filière
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {listedActeurs.length} résultat
              {listedActeurs.length > 1 ? "s" : ""}
              {listQuery && ` sur ${acteursBySecteur.length} acteurs`}
            </p>
          </div>
          <label className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              aria-label="Rechercher parmi les acteurs de la filière"
              placeholder="Nom, type, adresse..."
              value={listQuery}
              onChange={(event) => {
                setListQuery(event.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm text-slate-800 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/10"
            />
          </label>
        </div>

        {loading ? (
          <div className="flex min-h-48 items-center justify-center text-sm text-slate-500">
            Chargement des acteurs depuis Supabase...
          </div>
        ) : shownActeurs.length > 0 ? (
          <>
            <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {shownActeurs.map((acteur) => (
                <li key={String(acteur.id)}>
                  <button
                    type="button"
                    onClick={() => setSelectedActeurForDetail(acteur)}
                    className={`group flex h-full w-full flex-col rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-primary/30 hover:shadow-md ${focusRing}`}
                  >
                    <span className="flex w-full items-start justify-between gap-3">
                      <span className="min-w-0">
                        <span className="block truncate text-sm font-bold text-slate-900">
                          {acteur.nom_officiel || "Acteur sans nom"}
                        </span>
                        {acteur.accronyme?.trim() && (
                          <span className="mt-0.5 block text-xs text-slate-500">
                            {acteur.accronyme.trim()}
                          </span>
                        )}
                      </span>
                      <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-primary" />
                    </span>

                    <span className="mt-3 inline-flex max-w-full items-center self-start rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                      <span className="truncate">
                        {getCanonicalIccValues(
                          acteur.type_acteur,
                          ICC_COLUMN_OPTIONS.type_acteur,
                        ).join(", ")}
                      </span>
                    </span>

                    <span className="mt-3 line-clamp-2 min-h-10 text-sm leading-5 text-slate-600">
                      {acteur.produit_service ||
                        "Aucune description renseignée."}
                    </span>

                    <span className="mt-auto flex items-start gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span className="line-clamp-2">
                        {acteur.adresse || "Adresse non renseignée"}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>

            {listedActeurs.length > shownActeurs.length && (
              <div className="mt-5 flex justify-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}
                  className={`rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-primary/30 hover:bg-slate-50 ${focusRing}`}
                >
                  Afficher plus ({listedActeurs.length - shownActeurs.length}{" "}
                  restants)
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="flex min-h-48 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-5 text-center">
            <Building2 className="h-8 w-8 text-slate-400" />
            <p className="mt-3 text-sm font-semibold text-slate-700">
              {listQuery
                ? "Aucun acteur ne correspond à cette recherche."
                : "Aucun acteur recensé dans cette filière."}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Les résultats reflètent les fiches actuellement disponibles dans
              Supabase.
            </p>
          </div>
        )}
      </section>

      {/* <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-4 py-5 sm:px-6">
          <h2 className="text-base font-bold text-slate-900">
            Comparaison des secteurs
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-2xl text-left text-sm">
            <caption className="sr-only">
              Effectif et part du référentiel par secteur ICC
            </caption>
            <thead className="bg-slate-50 text-xs font-bold uppercase tracking-wide text-slate-500">
              <tr>
                <th scope="col" className="px-5 py-3">
                  Filière
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Acteurs
                </th>
                <th scope="col" className="px-5 py-3">
                  Part du référentiel
                </th>
                <th scope="col" className="px-5 py-3">
                  Type dominant
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {allSecteursSummary.map((summary) => {
                const selected = summary.name === selectedSecteurName;
                return (
                  <tr
                    key={summary.name}
                    className={`transition-colors hover:bg-slate-50 ${
                      selected ? "bg-primary/[0.035]" : ""
                    }`}
                  >
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => {
                          selectSecteur(summary.name);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                        className={`flex items-center gap-2 text-left font-semibold text-slate-800 hover:text-primary ${focusRing}`}
                      >
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: summary.color }}
                        />
                        {summary.name.trim()}
                      </button>
                    </td>
                    <td className="px-5 py-3 text-right font-bold tabular-nums text-slate-800">
                      {summary.count}
                    </td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <span className="h-1.5 w-28 overflow-hidden rounded-full bg-slate-100">
                          <span
                            className="block h-full rounded-full"
                            style={{
                              width: `${summary.share}%`,
                              backgroundColor: summary.color,
                            }}
                          />
                        </span>
                        <span className="w-12 text-xs tabular-nums text-slate-500">
                          {summary.share.toFixed(1)} %
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-slate-600">
                      {summary.dominantType}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section> */}
    </main>
  );
};
