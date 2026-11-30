import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import L from "leaflet";
import { AlertTriangle, RefreshCw, Search } from "lucide-react";
import { iccService, type HostedIccActeur } from "../services/iccService";
import { useApp } from "../context/AppContext";
import {
  geocodeAddress,
  NominatimRateLimitError,
  type NominatimLocation,
} from "../services/nominatimService";
import {
  getCanonicalIccValues,
  ICC_COLUMN_OPTIONS,
} from "../models/iccColumnOptions";

interface InteractiveMapProps {
  acteurs: HostedIccActeur[];
  onSelectActeur: (acteur: HostedIccActeur) => void;
}

const sectorColors = ["#910033", "#5539B2", "#4DB27B", "#916800", "#3C1422"];

const splitActeurValues = (value: string | null | undefined) =>
  value
    ? [
        ...new Set(
          value
            .split(/[,;|\n]+/)
            .map((item) => item.trim())
            .filter(Boolean),
        ),
      ]
    : [];

const normalize = (value: string | null | undefined) =>
  (value ?? "")
    .trim()
    .toLocaleLowerCase("fr")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const hasValidCoordinates = (acteur: HostedIccActeur) =>
  typeof acteur.latitude === "number" &&
  Number.isFinite(acteur.latitude) &&
  acteur.latitude >= -90 &&
  acteur.latitude <= 90 &&
  typeof acteur.longitude === "number" &&
  Number.isFinite(acteur.longitude) &&
  acteur.longitude >= -180 &&
  acteur.longitude <= 180;

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  acteurs,
  onSelectActeur,
}) => {
  const { refreshData, loading } = useApp();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const geocodingStartedRef = useRef(false);
  const geocodingStoppedRef = useRef(false);
  const attemptedGeocodingIdsRef = useRef(new Set<string>());

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedSector, setSelectedSector] = useState("all");
  const [selectedActeurType, setSelectedActeurType] = useState("all");
  const [showMissingCoordsList, setShowMissingCoordsList] = useState(false);
  const [isGeocoding, setIsGeocoding] = useState(false);

  const secteurs: readonly string[] = ICC_COLUMN_OPTIONS.secteur_icc;
  const typesActeur: readonly string[] = ICC_COLUMN_OPTIONS.type_acteur;

  const acteursAvecCoordonnees = useMemo(
    () => acteurs.filter(hasValidCoordinates),
    [acteurs],
  );
  const acteursSansCoordonnees = useMemo(
    () => acteurs.filter((acteur) => !hasValidCoordinates(acteur)),
    [acteurs],
  );
  const acteursAGeocoder = useMemo(
    () =>
      acteurs.filter(
        (acteur) =>
          !hasValidCoordinates(acteur) && Boolean(acteur.adresse?.trim()),
      ),
    [acteurs],
  );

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

  useEffect(() => {
    if (loading || geocodingStartedRef.current || geocodingStoppedRef.current) {
      return;
    }

    const pendingActeurs = acteursAGeocoder.filter(
      (acteur) => !attemptedGeocodingIdsRef.current.has(String(acteur.id)),
    );
    if (pendingActeurs.length === 0) return;

    geocodingStartedRef.current = true;
    setIsGeocoding(true);

    const geocodeInBackground = async () => {
      let updatedCount = 0;

      try {
        for (const acteur of pendingActeurs) {
          attemptedGeocodingIdsRef.current.add(String(acteur.id));
          const actorName =
            acteur.nom_officiel || acteur.accronyme || String(acteur.id);
          let location: NominatimLocation | null;

          try {
            location = await geocodeAddress(acteur.adresse ?? "");
          } catch (error) {
            console.error(
              `Nominatim geocoding failed for ICC actor ${actorName}:`,
              error,
            );
            if (error instanceof NominatimRateLimitError) {
              geocodingStoppedRef.current = true;
              break;
            }
            continue;
          }

          try {
            if (!location) {
              await iccService.updateGeolocation(acteur.id, {
                latitude: null,
                longitude: null,
                geo_precision: "not_found",
              });
            } else {
              const hasStreetAddress = Boolean(
                location.address.house_number &&
                (location.address.road ||
                  location.address.pedestrian ||
                  location.address.residential),
              );
              await iccService.updateGeolocation(acteur.id, {
                latitude: location.latitude,
                longitude: location.longitude,
                geo_precision: hasStreetAddress
                  ? "exact_address"
                  : "approximate_locality",
              });
            }
            updatedCount += 1;
          } catch (error) {
            console.error(
              `Supabase geolocation update failed for ICC actor ${actorName}:`,
              error,
            );
            geocodingStoppedRef.current = true;
            break;
          }

        }
      } finally {
        try {
          if (updatedCount > 0) await refreshData({ silent: true });
        } finally {
          geocodingStartedRef.current = false;
          setIsGeocoding(false);
        }
      }
    };

    void geocodeInBackground();
  }, [acteursAGeocoder, loading, refreshData]);

  // Initialize the map using OpenStreetMap tiles.
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [34.5, 9.8],
      zoom: 7,
      minZoom: 6,
      maxZoom: 18,
    });
    const tileUrl =
      import.meta.env.VITE_OSM_TILE_URL?.trim() ||
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

    L.tileLayer(tileUrl, {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors · Géocodage par <a href="https://nominatim.openstreetmap.org/">Nominatim</a>',
      maxZoom: 19,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapInstanceRef.current = map;

    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 200);
    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      markersLayerRef.current = null;
      mapInstanceRef.current = null;
    };
  }, []);

  // Markers use only coordinates stored with the Supabase actor rows.
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    const bounds = L.latLngBounds([]);

    acteursVisibles.forEach((acteur) => {
      const latitude = acteur.latitude;
      const longitude = acteur.longitude;
      if (latitude == null || longitude == null) return;
      bounds.extend([latitude, longitude]);

      const secteursActeur = splitActeurValues(acteur.secteur_icc);
      const secteurIndex = secteurs.indexOf(secteursActeur[0] ?? "");
      const color =
        sectorColors[
          (secteurIndex < 0 ? 0 : secteurIndex) % sectorColors.length
        ];
      const marker = L.circleMarker([latitude, longitude], {
        radius: 9,
        color,
        fillColor: color,
        fillOpacity: 0.8,
        weight: 2,
      });

      const popup = document.createElement("div");
      const title = document.createElement("strong");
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
      button.className =
        "mt-2 rounded bg-primary px-3 py-1 text-xs font-semibold text-white";
      button.textContent = "Consulter la fiche";
      button.addEventListener("click", () => onSelectActeur(acteur));
      popup.append(button);

      marker.bindPopup(popup);
      marker.addTo(layer);
    });

    if (acteursVisibles.length > 0 && bounds.isValid()) {
      map.fitBounds(bounds, { maxZoom: 12, padding: [32, 32] });
    }
  }, [acteursVisibles, secteurs, onSelectActeur]);

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedSector("all");
    setSelectedActeurType("all");
    setShowMissingCoordsList(false);
    mapInstanceRef.current?.flyTo([34.5, 9.8], 7);
  };

  return (
    <div className="flex h-[calc(100vh-4rem)] min-h-120 flex-col overflow-hidden bg-slate-900">
      <div className="z-20 flex shrink-0 flex-wrap items-center gap-3 border-b border-slate-700/80 bg-slate-800/90 px-4 py-3">
        <div className="relative min-w-48 flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="search"
            aria-label="Rechercher sur la carte"
            placeholder="Rechercher un acteur..."
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-900 py-2 pl-9 pr-3 text-xs text-slate-100 placeholder-slate-400 focus:border-primary focus:outline-none"
          />
        </div>

        <select
          aria-label="Filtrer par secteur ICC"
          value={selectedSector}
          onChange={(event) => setSelectedSector(event.target.value)}
          className="max-w-56 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-200"
        >
          <option value="all">Tous les secteurs ICC</option>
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
          className="max-w-64 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-2 text-xs text-slate-200"
        >
          <option value="all">Tous les types d'acteur</option>
          {typesActeur.map((typeActeur) => (
            <option key={typeActeur} value={typeActeur}>
              {typeActeur}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs text-slate-300">
          <span className="font-bold text-primary">
            {acteursVisibles.length}
          </span>
          <span>sur la carte</span>
        </div>

        <button
          type="button"
          disabled={loading || isGeocoding}
          onClick={() => void refreshData()}
          className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900/80 px-3 py-2 text-xs text-slate-300 hover:border-slate-500 disabled:cursor-wait disabled:opacity-50"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Actualiser
        </button>

        {acteursManquantsVisibles.length > 0 && (
          <button
            type="button"
            onClick={() => setShowMissingCoordsList((visible) => !visible)}
            className="flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-slate-900/80 px-3 py-2 text-xs text-amber-400 hover:border-amber-500/60"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            {acteursManquantsVisibles.length} sans coordonnées
          </button>
        )}

        {(searchQuery ||
          selectedSector !== "all" ||
          selectedActeurType !== "all") && (
          <button
            type="button"
            onClick={resetFilters}
            className="flex items-center gap-1.5 rounded-lg px-2 py-2 text-xs text-slate-400 hover:text-white"
          >
            <RefreshCw className="h-3 w-3" />
            Réinitialiser
          </button>
        )}
      </div>

      <div className="relative min-h-0 flex-1">
        <div ref={mapContainerRef} className="h-full w-full" />

        {showMissingCoordsList && acteursManquantsVisibles.length > 0 && (
          <div className="absolute bottom-4 right-4 z-500 max-h-72 w-80 max-w-[calc(100%-2rem)] overflow-y-auto rounded-xl border border-slate-700 bg-slate-900/95 p-4 text-xs shadow-xl">
            <h2 className="mb-3 font-bold text-white">
              Acteurs sans coordonnées
            </h2>
            <ul className="space-y-2">
              {acteursManquantsVisibles.map((acteur) => (
                <li
                  key={String(acteur.id)}
                  className="border-b border-slate-700 pb-2"
                >
                  <p className="font-semibold text-slate-200">
                    {acteur.nom_officiel || acteur.accronyme || "Acteur ICC"}
                  </p>
                  <p className="mt-0.5 text-slate-400">
                    {acteur.adresse || "Adresse Introuvable"}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};
