import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  getSecteurCouleur,
  getTypeActeurCouleur,
  getCanonicalIccValues,
  ICC_COLUMN_OPTIONS,
} from "../models/iccColumnOptions";
import {
  FullscreenControl,
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  NavigationControl,
  Popup,
  setWorkerUrl,
  type LngLatBoundsLike,
} from "maplibre-gl";
import mapLibreWorkerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import {
  AlertTriangle,
  ChevronDown,
  Layers,
  MapPinOff,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import type { HostedIccActeur } from "../services/iccService";
import { useApp } from "../context/AppContext";
import { parsePostgisPoint } from "../services/postgisLocation";

setWorkerUrl(mapLibreWorkerUrl);

interface InteractiveMapProps {
  acteurs: HostedIccActeur[];
  onSelectActeur: (acteur: HostedIccActeur) => void;
}

type LegendTab = "secteurs" | "types";

const TUNISIA_BOUNDS: LngLatBoundsLike = [
  [7.0, 30.0],
  [12.0, 37.6],
];

const MAP_MAX_BOUNDS: LngLatBoundsLike = [
  [3.0, 26.0],
  [16.0, 42.0],
];

const FALLBACK_COLOR = "#64748b";

const normalize = (value: string | null | undefined) =>
  (value ?? "")
    .trim()
    .toLocaleLowerCase("fr")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const getActeurCoordinates = (acteur: HostedIccActeur) => {
  const postgisPoint = parsePostgisPoint(acteur.location);

  if (postgisPoint) {
    return postgisPoint;
  }

  const latitude = Number(acteur.latitude);
  const longitude = Number(acteur.longitude);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180 ||
    (latitude === 0 && longitude === 0)
  ) {
    return null;
  }

  return { latitude, longitude };
};

const hasLocation = (acteur: HostedIccActeur) =>
  getActeurCoordinates(acteur) !== null;

const controlClass =
  "rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-200 transition-colors hover:border-slate-500 focus:border-primary focus:outline-none";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  acteurs,
  onSelectActeur,
}) => {
  const { isMenuOpen } = useApp();
  const mapWrapperRef = useRef<HTMLDivElement>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Marker[]>([]);

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSector, setSelectedSector] = useState("all");
  const [selectedActeurType, setSelectedActeurType] = useState("all");
  const [showMissingCoordsList, setShowMissingCoordsList] = useState(false);
  const [legendOpen, setLegendOpen] = useState(true);
  const [legendTab, setLegendTab] = useState<LegendTab>("secteurs");
  const [mapReady, setMapReady] = useState(false);

  const secteurs: readonly string[] = ICC_COLUMN_OPTIONS.secteur_icc;
  const typesActeur: readonly string[] = ICC_COLUMN_OPTIONS.type_acteur;

  const hasActiveFilters =
    Boolean(searchQuery) ||
    selectedSector !== "all" ||
    selectedActeurType !== "all";

  const acteursAvecCoordonnees = useMemo(
    () => acteurs.filter(hasLocation),
    [acteurs],
  );
  const acteursSansCoordonnees = useMemo(
    () => acteurs.filter((acteur) => !hasLocation(acteur)),
    [acteurs],
  );

  // Number of mapped actors per sector / type, shown in the legend
  const sectorCounts = useMemo(() => {
    const counts = new Map<string, number>();
    acteursAvecCoordonnees.forEach((acteur) => {
      getCanonicalIccValues(
        acteur.secteur_icc,
        ICC_COLUMN_OPTIONS.secteur_icc,
        true,
      ).forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
    });
    return counts;
  }, [acteursAvecCoordonnees]);

  const typeCounts = useMemo(() => {
    const counts = new Map<string, number>();
    acteursAvecCoordonnees.forEach((acteur) => {
      getCanonicalIccValues(
        acteur.type_acteur,
        ICC_COLUMN_OPTIONS.type_acteur,
      ).forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
    });
    return counts;
  }, [acteursAvecCoordonnees]);

  const matchesFilters = useCallback(
    (acteur: HostedIccActeur) => {
      const query = normalize(searchQuery);
      const matchesSearch =
        !query ||
        [
          acteur.nom_officiel,
          acteur.accronyme,
          acteur.type_acteur,
          acteur.secteur_icc,
          acteur.adresse,
        ].some((value) => normalize(value).includes(query));
      const matchesSector =
        selectedSector === "all" ||
        getCanonicalIccValues(
          acteur.secteur_icc,
          ICC_COLUMN_OPTIONS.secteur_icc,
          true,
        ).includes(selectedSector);
      const matchesType =
        selectedActeurType === "all" ||
        getCanonicalIccValues(
          acteur.type_acteur,
          ICC_COLUMN_OPTIONS.type_acteur,
        ).includes(selectedActeurType);

      return matchesSearch && matchesSector && matchesType;
    },
    [searchQuery, selectedSector, selectedActeurType],
  );

  const acteursVisibles = useMemo(
    () => acteursAvecCoordonnees.filter(matchesFilters),
    [acteursAvecCoordonnees, matchesFilters],
  );
  const acteursManquantsVisibles = useMemo(
    () => acteursSansCoordonnees.filter(matchesFilters),
    [acteursSansCoordonnees, matchesFilters],
  );

  // Initialize the map using OpenFreeMap vector tiles.
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = new MapLibreMap({
      container: mapContainerRef.current,
      style:
        import.meta.env.VITE_OPENFREEMAP_STYLE_URL?.trim() ||
        "https://tiles.openfreemap.org/styles/liberty",
      center: [9.5, 34.0],
      zoom: 7,
      minZoom: 4,
      maxZoom: 18,
      maxBounds: MAP_MAX_BOUNDS,
      attributionControl: {
        compact: true,
        customAttribution:
          'Géocodage par <a href="https://nominatim.openstreetmap.org/">Nominatim</a>',
      },
    });

    mapInstanceRef.current = map;
    map.addControl(new NavigationControl({ showCompass: false }), "top-left");
    map.addControl(
      new FullscreenControl({
        container: mapWrapperRef.current ?? undefined,
      }),
      "top-left",
    );

    map.once("load", () => {
      map.resize();
      map.fitBounds(TUNISIA_BOUNDS, { padding: 32, maxZoom: 7 });
      setMapReady(true);
    });

    return () => {
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Resize the map whenever its container changes size.
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(() => mapInstanceRef.current?.resize());
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  // Resize again after the hamburger menu animation.
  useEffect(() => {
    const timer = window.setTimeout(
      () => mapInstanceRef.current?.resize(),
      350,
    );
    return () => window.clearTimeout(timer);
  }, [isMenuOpen]);

  // Markers use only coordinates stored with the Supabase actor rows.
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];

    const bounds = new LngLatBounds();

    acteursVisibles.forEach((acteur) => {
      const location = getActeurCoordinates(acteur);
      if (!location) return;
      const { latitude, longitude } = location;

      const secteurActeur = getCanonicalIccValues(
        acteur.secteur_icc,
        ICC_COLUMN_OPTIONS.secteur_icc,
        true,
      )[0];

      const typeActeur = getCanonicalIccValues(
        acteur.type_acteur,
        ICC_COLUMN_OPTIONS.type_acteur,
      )[0];

      const sectorColor = secteurActeur
        ? getSecteurCouleur(secteurActeur)
        : FALLBACK_COLOR;
      const typeColor = typeActeur
        ? getTypeActeurCouleur(typeActeur)
        : FALLBACK_COLOR;

      // Fill = ICC sector, border = actor type
      const markerElement = document.createElement("div");
      markerElement.className = "wao-map-marker";
      markerElement.setAttribute(
        "aria-label",
        acteur.nom_officiel || acteur.accronyme || "Acteur ICC",
      );
      markerElement.title =
        acteur.nom_officiel || acteur.accronyme || "Acteur ICC";
      markerElement.style.backgroundColor = sectorColor;
      markerElement.style.borderColor = typeColor;

      const popup = document.createElement("div");
      popup.className = "wao-map-popup";
      const title = document.createElement("strong");
      title.className = "wao-map-popup-title";
      title.textContent =
        acteur.nom_officiel || acteur.accronyme || "Acteur ICC";
      popup.append(title);

      if (acteur.secteur_icc) {
        const secteur = document.createElement("p");
        secteur.textContent = acteur.secteur_icc;
        popup.append(secteur);
      }
      if (acteur.type_acteur) {
        const type = document.createElement("p");
        type.textContent = acteur.type_acteur;
        popup.append(type);
      }
      if (acteur.adresse) {
        const adresse = document.createElement("p");
        adresse.textContent = acteur.adresse;
        popup.append(adresse);
      }

      const button = document.createElement("button");
      button.type = "button";
      button.className = "wao-map-popup-button";
      button.textContent = "Consulter la fiche";
      button.addEventListener("click", () => onSelectActeur(acteur));
      popup.append(button);

      const marker = new Marker({
        element: markerElement,
        anchor: "center",
      })
        .setLngLat([longitude, latitude])
        .setPopup(new Popup({ offset: 14 }).setDOMContent(popup))
        .addTo(map);

      markersRef.current.push(marker);
      bounds.extend([longitude, latitude]);
    });

    if (hasActiveFilters && !bounds.isEmpty()) {
      map.fitBounds(bounds, { padding: 80, maxZoom: 12, duration: 600 });
    }
  }, [acteursVisibles, onSelectActeur, hasActiveFilters]);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedSector("all");
    setSelectedActeurType("all");
    setShowMissingCoordsList(false);
    mapInstanceRef.current?.fitBounds(TUNISIA_BOUNDS, {
      padding: 32,
      maxZoom: 7,
    });
  };

  const legendItems =
    legendTab === "secteurs"
      ? {
          values: secteurs,
          counts: sectorCounts,
          selected: selectedSector,
          select: setSelectedSector,
        }
      : {
          values: typesActeur,
          counts: typeCounts,
          selected: selectedActeurType,
          select: setSelectedActeurType,
        };

  return (
    <section
      aria-label="Cartographie des acteurs ICC"
      className="mx-auto my-5 flex h-[min(68vh,44rem)] min-h-96 w-[calc(100%-2rem)] max-w-375 flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-xl shadow-black/20"
    >
      {/* Filter bar */}
      <div className="z-20 flex shrink-0 flex-wrap items-center gap-2.5 border-b border-slate-700/80 bg-slate-800/90 px-4 py-3">
        <div className="relative min-w-48 flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            aria-label="Rechercher sur la carte"
            placeholder="Rechercher un acteur, une adresse…"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-500 transition-colors hover:border-slate-500 focus:border-primary focus:outline-none"
          />
        </div>

        <select
          aria-label="Filtrer par secteur ICC"
          value={selectedSector}
          onChange={(event) => setSelectedSector(event.target.value)}
          className={`max-w-56 ${controlClass}`}
        >
          <option value="all">Tous les secteurs</option>
          {secteurs.map((secteur) => (
            <option key={secteur} value={secteur}>
              {secteur}
            </option>
          ))}
        </select>

        <select
          aria-label="Filtrer par type d'acteur"
          value={selectedActeurType}
          onChange={(event) => setSelectedActeurType(event.target.value)}
          className={`max-w-64 ${controlClass}`}
        >
          <option value="all">Tous les types d'acteur</option>
          {typesActeur.map((typeActeur) => (
            <option key={typeActeur} value={typeActeur}>
              {typeActeur}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className={`flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs text-slate-400 hover:text-white ${focusRing}`}
          >
            <RefreshCw className="h-3 w-3" />
            Réinitialiser
          </button>
        )}

        <div className="ml-auto flex items-center gap-2">
          <p
            aria-live="polite"
            className="rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs text-slate-300"
          >
            <span className="font-bold tabular-nums text-primary">
              {acteursVisibles.length}
            </span>{" "}
            sur la carte
          </p>

          {acteursManquantsVisibles.length > 0 && (
            <button
              type="button"
              onClick={() => setShowMissingCoordsList((visible) => !visible)}
              aria-expanded={showMissingCoordsList}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs transition-colors ${focusRing} ${
                showMissingCoordsList
                  ? "border-amber-500/60 bg-amber-500/10 text-amber-300"
                  : "border-amber-500/30 bg-slate-900/80 text-amber-400 hover:border-amber-500/60"
              }`}
            >
              <AlertTriangle className="h-3.5 w-3.5" />
              {acteursManquantsVisibles.length} sans coordonnées
            </button>
          )}
        </div>
      </div>

      <div ref={mapWrapperRef} className="relative min-h-0 flex-1">
        <div ref={mapContainerRef} className="h-full w-full" />

        {!mapReady && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-900 text-sm text-slate-400">
            Chargement de la carte…
          </div>
        )}

        {/* No result for the current filters */}
        {mapReady && hasActiveFilters && acteursVisibles.length === 0 && (
          <div
            role="status"
            className="absolute left-1/2 top-4 z-10 flex -translate-x-1/2 items-center gap-3 rounded-xl border border-slate-600 bg-slate-950/95 px-4 py-2.5 text-xs text-slate-200 shadow-xl backdrop-blur-sm"
          >
            <MapPinOff className="h-4 w-4 shrink-0 text-slate-400" />
            Aucun acteur localisé ne correspond à ces filtres.
            <button
              type="button"
              onClick={resetFilters}
              className={`font-semibold text-primary hover:underline ${focusRing}`}
            >
              Réinitialiser
            </button>
          </div>
        )}

        {/* Legend (bottom-left): also works as a filter */}
        {!isMenuOpen && (
          <div className="absolute bottom-6 left-3 z-10 flex max-h-[calc(100%-9rem)] w-72 max-w-[calc(100%-1.5rem)] flex-col overflow-hidden rounded-xl border border-slate-600/80 bg-slate-950/90 shadow-xl backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setLegendOpen((open) => !open)}
              aria-expanded={legendOpen}
              className={`flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm font-semibold text-white hover:bg-slate-800/60 ${focusRing}`}
            >
              <Layers className="h-4 w-4 text-primary" />
              <span className="flex-1 text-primary">Légende</span>
              <ChevronDown
                className={`h-4 w-4 text-slate-400 transition-transform ${
                  legendOpen ? "" : "rotate-180"
                }`}
              />
            </button>

            {legendOpen && (
              <div className="flex min-h-0 flex-1 flex-col border-t border-slate-700">
                {/* How to read a marker */}
                <div className="flex items-center gap-3 px-3 py-2.5 text-xs text-slate-400">
                  <span
                    aria-hidden="true"
                    className="h-5 w-5 shrink-0 rounded-full border-[3px] border-slate-300 bg-slate-500"
                  />
                  <span className="leading-snug">
                    Le cœur indique le secteur, le contour le type d'acteur.
                  </span>
                </div>

                <div
                  role="tablist"
                  aria-label="Type de légende"
                  className="mx-3 flex gap-2 rounded-lg bg-slate-900 p-0.5 text-xs"
                >
                  {(
                    [
                      ["secteurs", "Secteurs"],
                      ["types", "Types d'acteurs"],
                    ] as const
                  ).map(([tab, label]) => (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={legendTab === tab}
                      onClick={() => setLegendTab(tab)}
                      className={`flex-1 rounded-md px-0.5 py-1.5 font-medium transition-colors ${focusRing} ${
                        legendTab === tab
                          ? "bg-secondary text-white"
                          : "text-secondary hover:text-secondary/80 hover:bg-secondary/10"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <ul
                  role="tabpanel"
                  className="mt-2 min-h-0 flex-1 space-y-0.5 overflow-y-auto px-2 pb-2"
                >
                  {legendItems.values.map((value) => {
                    const count = legendItems.counts.get(value) ?? 0;
                    const active = legendItems.selected === value;
                    const color =
                      legendTab === "secteurs"
                        ? getSecteurCouleur(value)
                        : getTypeActeurCouleur(value);

                    return (
                      <li key={value}>
                        <button
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            legendItems.select(active ? "all" : value)
                          }
                          className={`flex w-full items-center gap-2.5 rounded-lg px-2 py-1.5 text-left transition-colors ${focusRing} ${
                            active
                              ? "bg-slate-800 ring-1 ring-slate-600"
                              : "hover:bg-slate-800/70"
                          }`}
                        >
                          {legendTab === "secteurs" ? (
                            <span
                              aria-hidden="true"
                              className="h-3.5 w-3.5 shrink-0 rounded-full border border-white/30"
                              style={{ backgroundColor: color }}
                            />
                          ) : (
                            <span
                              aria-hidden="true"
                              className="h-3.5 w-3.5 shrink-0 rounded-full border-[3px] bg-transparent"
                              style={{ borderColor: color }}
                            />
                          )}
                          <span
                            className={`min-w-0 flex-1 text-xs leading-tight ${
                              count === 0
                                ? "text-slate-500"
                                : active
                                  ? "font-semibold text-white"
                                  : "text-slate-200"
                            }`}
                          >
                            {value.trim()}
                          </span>
                          <span className="text-[11px] tabular-nums text-slate-500">
                            {count}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* Actors without coordinates (top-right), hidden when the menu is open */}
        {!isMenuOpen &&
          showMissingCoordsList &&
          acteursManquantsVisibles.length > 0 && (
            <div className="absolute right-3 top-3 z-10 flex max-h-[60%] w-80 max-w-[calc(100%-1.5rem)] flex-col overflow-hidden rounded-xl border border-slate-700 bg-slate-900/95 shadow-xl backdrop-blur-sm">
              <div className="flex items-center justify-between border-b border-slate-700 px-4 py-2.5">
                <h2 className="text-xs font-bold text-white">
                  Acteurs sans coordonnées ({acteursManquantsVisibles.length})
                </h2>
                <button
                  type="button"
                  onClick={() => setShowMissingCoordsList(false)}
                  aria-label="Fermer"
                  className={`rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white ${focusRing}`}
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <ul className="space-y-2 overflow-y-auto p-4 text-xs">
                {acteursManquantsVisibles.map((acteur) => (
                  <li
                    key={String(acteur.id)}
                    className="border-b border-slate-700 pb-2 last:border-0"
                  >
                    <p className="font-semibold text-slate-200">
                      {acteur.nom_officiel || acteur.accronyme || "Acteur ICC"}
                    </p>
                    <p className="mt-0.5 text-slate-400">
                      {acteur.adresse || "Adresse introuvable"}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}
      </div>
    </section>
  );
};
