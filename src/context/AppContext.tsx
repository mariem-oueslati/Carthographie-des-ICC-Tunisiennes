import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useMemo,
  useCallback,
  useRef,
} from "react";
import { iccService, type HostedIccActeur } from "../services/iccService";
import type {
  BackendHealthStatus,
  CentralSyncStatus,
  DuplicateCandidatePair,
  EcosystemNews,
  FundingMechanism,
  Infrastructure,
  MigrationReport,
  ProjectEvent,
  QualityIssue,
  ValidationStatus,
  WebSource,
} from "../models/types";
import { supabase } from "../lib/supabase";
import {
  geocodeAddress,
  getGeolocationPrecision,
  NominatimRateLimitError,
} from "../services/nominatimService";

type HostedIccActeurUpdates = Partial<Omit<HostedIccActeur, "id">>;

const prepareHostedActeur = (
  acteur: HostedIccActeurUpdates,
): Omit<HostedIccActeur, "id"> => {
  const nom_officiel = acteur.nom_officiel?.trim();
  if (!nom_officiel) {
    throw new Error("Le champ nom_officiel est obligatoire.");
  }

  return {
    nom_officiel: acteur.nom_officiel ?? null,
    accronyme: acteur.accronyme ?? null,
    type_acteur: acteur.type_acteur ?? null,
    nature_juridique: acteur.nature_juridique ?? null,
    date_creation: acteur.date_creation ?? null,
    produit_service: acteur.produit_service ?? null,
    taille: acteur.taille ?? null,
    secteur_icc: acteur.secteur_icc ?? null,
    modele_eco: acteur.modele_eco ?? null,
    cible: acteur.cible ?? null,
    perimetre_marche: acteur.perimetre_marche ?? null,
    email: acteur.email ?? null,
    num: acteur.num ?? null,
    adresse: acteur.adresse ?? null,
    sources: acteur.sources ?? null,
    latitude: acteur.latitude ?? null,
    longitude: acteur.longitude ?? null,
    geo_precision: acteur.geo_precision ?? "unknown",
    validation_status: acteur.validation_status ?? "En attente",
  };
};

const normalizeAddress = (address: string | null | undefined) =>
  (address ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase("fr");

const hasValidCoordinates = (acteur: {
  latitude?: number | null;
  longitude?: number | null;
}) =>
  typeof acteur.latitude === "number" &&
  Number.isFinite(acteur.latitude) &&
  acteur.latitude >= -90 &&
  acteur.latitude <= 90 &&
  typeof acteur.longitude === "number" &&
  Number.isFinite(acteur.longitude) &&
  acteur.longitude >= -180 &&
  acteur.longitude <= 180;

const geocodeActeurIfNeeded = async (
  acteur: Omit<HostedIccActeur, "id">,
): Promise<Omit<HostedIccActeur, "id">> => {
  const address = acteur.adresse?.trim() ?? "";
  if (!address || hasValidCoordinates(acteur)) return acteur;

  try {
    const location = await geocodeAddress(address);
    return {
      ...acteur,
      latitude: location?.latitude ?? null,
      longitude: location?.longitude ?? null,
      geo_precision: location ? getGeolocationPrecision(location) : "not_found",
    };
  } catch (error) {
    console.error(
      "Geocoding the ICC address failed; it will be retried in the background:",
      error,
    );
    return {
      ...acteur,
      latitude: null,
      longitude: null,
      geo_precision: "address_changed",
    };
  }
};

const unsupportedSchemaOperation =
  (message: string) =>
  async (...args: unknown[]): Promise<never> => {
    void args;
    throw new Error(message);
  };

const createBackendHealth = (
  connected: boolean,
  message?: string,
): BackendHealthStatus => ({
  status: connected ? "ok" : "error",
  serverTime: new Date().toISOString(),
  environment: import.meta.env.MODE,
  supabase: {
    configured: true,
    status: connected ? "connected" : "connection_error",
    message,
  },
  version: "0.2.0",
});

export type NavTab =
  | "home"
  | "dashboard"
  | "map"
  | "acteurs"
  | "import"
  | "sources"
  | "secteur_iccs"
  | "reports"
  | "news"
  | "ai-assistant";

interface AppContextType {
  acteurs: HostedIccActeur[];
  infrastructures: Infrastructure[];
  projectsEvents: ProjectEvent[];
  fundingMechanisms: FundingMechanism[];
  sources: WebSource[];
  news: EcosystemNews[];
  loading: boolean;
  isGeocoding: boolean;
  isMenuOpen: boolean;
  setIsMenuOpen: (open: boolean) => void;
  acteurLoadError: string | null;
  filterDemo: "all" | "real-only" | "demo-only";
  setFilterDemo: (val: "all" | "real-only" | "demo-only") => void;
  filteredActeurs: HostedIccActeur[];
  qualityIssues: QualityIssue[];
  duplicateCandidates: DuplicateCandidatePair[];
  activeTab: NavTab;
  setActiveTab: (tab: NavTab) => void;
  selectedActeurForDetail: HostedIccActeur | null;
  setSelectedActeurForDetail: (acteur: HostedIccActeur | null) => void;
  backendHealth: BackendHealthStatus | null;
  centralSyncStatus: CentralSyncStatus;
  checkBackendHealth: () => Promise<BackendHealthStatus>;
  migrateLocalToCentral: (options?: {
    forceDuplicateNames?: boolean;
  }) => Promise<MigrationReport>;
  refreshData: (options?: { silent?: boolean }) => Promise<void>;
  createActeur: (
    acteurData: HostedIccActeurUpdates,
    authorName?: string,
  ) => Promise<HostedIccActeur>;
  createActeurs: (
    acteursData: HostedIccActeurUpdates[],
  ) => Promise<HostedIccActeur[]>;
  updateActeur: (
    id: string | number,
    updates: HostedIccActeurUpdates,
    authorName?: string,
    reason?: string,
  ) => Promise<void>;
  deleteActeur: (id: string | number) => Promise<void>;
  setValidationStatus: (
    id: string,
    status: ValidationStatus,
    notes?: string,
  ) => Promise<void>;
  mergeActeurs: (primaryId: string, candidateId: string) => Promise<void>;
  dismissDuplicatePair: (pairKey: string) => Promise<void>;
  createInfrastructure: (infra: Infrastructure) => Promise<void>;
  deleteInfrastructure: (id: string) => Promise<void>;
  createProjectEvent: (proj: ProjectEvent) => Promise<void>;
  deleteProjectEvent: (id: string) => Promise<void>;
  createFundingMechanism: (fund: FundingMechanism) => Promise<void>;
  deleteFundingMechanism: (id: string) => Promise<void>;
  createSource: (source: WebSource) => Promise<void>;
  updateSource: (id: string, updates: Partial<WebSource>) => Promise<void>;
  deleteSource: (id: string) => Promise<void>;
  createNews: (item: EcosystemNews) => Promise<void>;
  deleteNews: (id: string) => Promise<void>;
  resetToDemo: () => Promise<void>;
  exportBackup: () => Promise<string>;
  importBackup: (json: string) => Promise<{
    acteurCount: number;
    infraCount: number;
    projectCount: number;
    fundingCount: number;
    relationshipCount: number;
  }>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [acteurs, setActeurs] = useState<HostedIccActeur[]>([]);
  const infrastructures: Infrastructure[] = [];
  const projectsEvents: ProjectEvent[] = [];
  const fundingMechanisms: FundingMechanism[] = [];
  /*const [relationships, setRelationships] = useState<ActeurRelationship[]>([]);*/
  const sources: WebSource[] = [];
  const news: EcosystemNews[] = [];
  const [loading, setLoading] = useState(true);
  const [acteurLoadError, setActeurLoadError] = useState<string | null>(null);
  const [isGeocoding, setIsGeocoding] = useState(false);
  const [geocodingRetryVersion, setGeocodingRetryVersion] = useState(0);
  const geocodingInProgressRef = useRef(false);
  const attemptedGeocodingAddressesRef = useRef(new Map<string, string>());
  const geocodingRetryTimerRef = useRef<number | null>(null);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [filterDemo, setFilterDemo] = useState<
    "all" | "real-only" | "demo-only"
  >("all");
  const qualityIssues: QualityIssue[] = [];
  const duplicateCandidates: DuplicateCandidatePair[] = [];
  const [activeTab, setActiveTab] = useState<NavTab>("home");
  const [selectedActeurForDetail, setSelectedActeurForDetail] =
    useState<HostedIccActeur | null>(null);
  const [backendHealth, setBackendHealth] =
    useState<BackendHealthStatus | null>(null);

  const [centralSyncStatus, setCentralSyncStatus] = useState<CentralSyncStatus>(
    {
      mode: "central",
      isSupabaseConfigured: false,
      isConnected: false,
      localActeurCount: 0,
      centralActeurCount: 0,
    },
  );

  const refreshData = useCallback(
    async (options: { silent?: boolean } = {}) => {
      if (!options.silent) setLoading(true);
      try {
        const allActeurs = await iccService.getAllActeurs();
        setActeurs(allActeurs);
        setActeurLoadError(null);
        setCentralSyncStatus((prev) => ({
          ...prev,
          isSupabaseConfigured: true,
          isConnected: true,
          mode: "central",
          centralActeurCount: allActeurs.length,
          lastCheckTimestamp: new Date().toISOString(),
          lastError: undefined,
        }));
        setBackendHealth(createBackendHealth(true));
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "La lecture de la table ICC hébergée a échoué.";
        console.error(
          "Failed to load ICC acteurs from hosted Supabase:",
          error,
        );
        setActeurs([]);
        setActeurLoadError(message);
        setCentralSyncStatus((prev) => ({
          ...prev,
          isConnected: false,
          mode: "central",
          centralActeurCount: 0,
          lastCheckTimestamp: new Date().toISOString(),
          lastError: message,
        }));
        setBackendHealth(createBackendHealth(false, message));
      } finally {
        if (!options.silent) setLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    const channel = supabase
      .channel("icc-realtime")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "icc",
        },
        () => {
          refreshData({ silent: true });
        },
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [refreshData]);

  const checkBackendHealth =
    useCallback(async (): Promise<BackendHealthStatus> => {
      try {
        await iccService.checkConnection();
        const health = createBackendHealth(true);
        setBackendHealth(health);
        return health;
      } catch (error) {
        const detail =
          error instanceof Error
            ? error.message
            : "Erreur inconnue lors du contrôle de Supabase.";
        const health = createBackendHealth(false, detail);
        setBackendHealth(health);
        return health;
      }
    }, []);

  const migrateLocalToCentral = useCallback(
    async (options?: {
      forceDuplicateNames?: boolean;
    }): Promise<MigrationReport> => {
      void options;
      throw new Error(
        "La migration locale est désactivée : la table Supabase icc est l'unique source des acteurs.",
      );
    },
    [],
  );

  useEffect(() => {
    void Promise.resolve().then(() => refreshData());
  }, [refreshData]);

  useEffect(() => {
    if (
      loading ||
      !centralSyncStatus.isConnected ||
      geocodingInProgressRef.current
    ) {
      return;
    }

    const pendingActeurs = acteurs.filter((acteur) => {
      const id = String(acteur.id);
      const address = acteur.adresse?.trim() ?? "";
      const addressKey = normalizeAddress(address);

      return (
        address.length > 0 &&
        !hasValidCoordinates(acteur) &&
        acteur.geo_precision !== "not_found" &&
        attemptedGeocodingAddressesRef.current.get(id) !== addressKey
      );
    });

    if (pendingActeurs.length === 0) return;

    geocodingInProgressRef.current = true;
    setIsGeocoding(true);

    const geocodePendingActeurs = async () => {
      let updatedCount = 0;
      let retryDelay: number | null = null;

      try {
        for (const acteur of pendingActeurs) {
          const id = String(acteur.id);
          const address = acteur.adresse?.trim() ?? "";
          const addressKey = normalizeAddress(address);
          const acteurNom =
            acteur.nom_officiel || acteur.accronyme || String(acteur.id);
          let location: Awaited<ReturnType<typeof geocodeAddress>>;

          try {
            location = await geocodeAddress(address);
          } catch (error) {
            console.error(`Échec de géolocalisation de ${acteurNom}:`, error);
            retryDelay =
              error instanceof NominatimRateLimitError ? 60_000 : 30_000;
            break;
          }

          try {
            await iccService.updateGeolocation(
              acteur.id,
              {
                latitude: location?.latitude ?? null,
                longitude: location?.longitude ?? null,
                geo_precision: location
                  ? getGeolocationPrecision(location)
                  : "not_found",
              },
              { expectedAddress: acteur.adresse ?? undefined },
            );
            attemptedGeocodingAddressesRef.current.set(id, addressKey);
            updatedCount += 1;
          } catch (error) {
            console.error(
              `Impossible d'enregistrer la géolocalisation de ${acteurNom}:`,
              error,
            );
            retryDelay = 60_000;
            break;
          }
        }
      } finally {
        try {
          if (updatedCount > 0 || retryDelay !== null) {
            await refreshData({ silent: true });
          }
        } finally {
          geocodingInProgressRef.current = false;
          setIsGeocoding(false);
        }

        if (retryDelay !== null && geocodingRetryTimerRef.current === null) {
          geocodingRetryTimerRef.current = window.setTimeout(() => {
            geocodingRetryTimerRef.current = null;
            setGeocodingRetryVersion((version) => version + 1);
          }, retryDelay);
        }
      }
    };

    void geocodePendingActeurs();
  }, [
    acteurs,
    centralSyncStatus.isConnected,
    geocodingRetryVersion,
    loading,
    refreshData,
  ]);

  useEffect(
    () => () => {
      if (geocodingRetryTimerRef.current !== null) {
        window.clearTimeout(geocodingRetryTimerRef.current);
      }
    },
    [],
  );

  const filteredActeurs = useMemo(() => {
    if (filterDemo === "demo-only") {
      return [];
    }
    return acteurs;
  }, [acteurs, filterDemo]);

  const createActeur = async (
    acteurData: HostedIccActeurUpdates,
    authorName = "Contributeur",
  ): Promise<HostedIccActeur> => {
    void authorName;
    if (!centralSyncStatus.isConnected) {
      throw new Error(
        "Connectez-vous à Supabase avant de créer un acteur ICC.",
      );
    }
    const createdActeur = await iccService.createActeur(
      await geocodeActeurIfNeeded(prepareHostedActeur(acteurData)),
    );
    await refreshData();
    return createdActeur;
  };

  const createActeurs = async (
    acteursData: HostedIccActeurUpdates[],
  ): Promise<HostedIccActeur[]> => {
    if (!centralSyncStatus.isConnected) {
      throw new Error(
        "Connectez-vous à Supabase avant d'importer des acteurs ICC.",
      );
    }
    if (acteursData.length === 0) return [];

    const records = acteursData.map(prepareHostedActeur);
    const createdActeurs = await iccService.createActeurs(records);
    await refreshData({ silent: true });
    return createdActeurs;
  };

  const updateActeur = async (
    id: string | number,
    updates: HostedIccActeurUpdates,
    authorName = "Contributeur",
    reason = "Mise à jour des informations",
  ) => {
    void authorName;
    void reason;
    const existing = acteurs.find((a) => String(a.id) === String(id));
    if (!existing) {
      throw new Error(`L'acteur ICC ${id} n'est pas chargé depuis Supabase.`);
    }

    if (!centralSyncStatus.isConnected) {
      throw new Error(
        "Connectez-vous à Supabase avant de modifier un acteur ICC.",
      );
    }
    if (Object.keys(updates).length === 0) {
      throw new Error(
        "Aucune colonne ICC française à modifier n'a été fournie.",
      );
    }

    let updatesToSave = updates;
    const addressChanged =
      updates.adresse !== undefined &&
      normalizeAddress(updates.adresse) !== normalizeAddress(existing.adresse);
    const nextLatitude =
      updates.latitude === undefined ? existing.latitude : updates.latitude;
    const nextLongitude =
      updates.longitude === undefined ? existing.longitude : updates.longitude;
    const coordinatesChanged =
      (nextLatitude ?? null) !== (existing.latitude ?? null) ||
      (nextLongitude ?? null) !== (existing.longitude ?? null);

    if (addressChanged && !coordinatesChanged) {
      const newAddress = updates.adresse?.trim() ?? "";
      try {
        const location = newAddress ? await geocodeAddress(newAddress) : null;
        updatesToSave = {
          ...updates,
          latitude: location?.latitude ?? null,
          longitude: location?.longitude ?? null,
          geo_precision: location
            ? getGeolocationPrecision(location)
            : newAddress
              ? "not_found"
              : "unknown",
        };
      } catch (error) {
        console.error(
          "Geocoding the edited address failed; the map will retry it in the background:",
          error,
        );
        updatesToSave = {
          ...updates,
          latitude: null,
          longitude: null,
          geo_precision: "address_changed",
        };
      }
    }

    const updatedActeur = await iccService.updateActeur(id, updatesToSave);
    if (String(selectedActeurForDetail?.id) === String(id)) {
      setSelectedActeurForDetail(updatedActeur);
    }
    await refreshData();
  };

  const deleteActeur = async (id: string | number) => {
    const existing = acteurs.find((acteur) => String(acteur.id) === String(id));
    if (!existing) {
      throw new Error(
        "Seuls les acteurs chargés depuis Supabase peuvent être supprimés.",
      );
    }
    if (!centralSyncStatus.isConnected) {
      throw new Error(
        "Connectez-vous à Supabase avant de supprimer un acteur ICC.",
      );
    }
    await iccService.deleteActeur(id);
    if (String(selectedActeurForDetail?.id) === String(id)) {
      setSelectedActeurForDetail(null);
    }
    await refreshData();
  };

  const setValidationStatus = unsupportedSchemaOperation(
    "La table Supabase icc ne contient pas de colonne de validation.",
  );
  const mergeActeurs = unsupportedSchemaOperation(
    "La table Supabase icc ne permet pas de fusionner des acteurs.",
  );
  const dismissDuplicatePair = unsupportedSchemaOperation(
    "La table Supabase icc ne contient pas les données de détection des doublons.",
  );

  // Infrastructure CRUD
  const createInfrastructure = unsupportedSchemaOperation(
    "Le schéma Supabase icc ne contient pas de table d'infrastructures.",
  );
  const deleteInfrastructure = createInfrastructure;

  // Projects CRUD
  const createProjectEvent = unsupportedSchemaOperation(
    "Le schéma Supabase icc ne contient pas de projets ni d'événements.",
  );
  const deleteProjectEvent = createProjectEvent;

  // Funding Mechanisms CRUD
  const createFundingMechanism = unsupportedSchemaOperation(
    "Le schéma Supabase icc ne contient pas de mécanismes de financement.",
  );
  const deleteFundingMechanism = createFundingMechanism;

  // Web Sources & News
  const createSource = unsupportedSchemaOperation(
    "Le schéma Supabase icc ne contient pas de sources web.",
  );
  const updateSource = createSource;
  const deleteSource = createSource;
  const createNews = unsupportedSchemaOperation(
    "Le schéma Supabase icc ne contient pas d'actualités.",
  );
  const deleteNews = createNews;

  const resetToDemo = async () => {
    throw new Error("Les acteurs de démonstration sont désactivés.");
  };

  const exportBackup = async () => {
    return JSON.stringify(await iccService.getAllActeurs(), null, 2);
  };

  const importBackup = unsupportedSchemaOperation(
    "L'importation groupée n'est pas prise en charge par la table Supabase icc.",
  );

  // Listen for real-time changes in the hosted ICC table
  useEffect(() => {
    const channel = supabase
      .channel("icc-realtime-changes")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "icc",
        },
        (payload) => {
          void refreshData({ silent: true });
        },
      )
      .subscribe((status) => {
        console.log("ICC Realtime subscription status:", status);
      });

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [refreshData]);

  return (
    <AppContext.Provider
      value={{
        acteurs,
        infrastructures,
        projectsEvents,
        fundingMechanisms,
        sources,
        news,
        loading,
        isGeocoding,
        isMenuOpen,
        setIsMenuOpen,
        acteurLoadError,
        filterDemo,
        setFilterDemo,
        filteredActeurs,
        qualityIssues,
        duplicateCandidates,
        activeTab,
        setActiveTab,
        selectedActeurForDetail,
        setSelectedActeurForDetail,
        backendHealth,
        centralSyncStatus,
        checkBackendHealth,
        migrateLocalToCentral,
        refreshData,
        createActeur,
        createActeurs,
        updateActeur,
        deleteActeur,
        setValidationStatus,
        mergeActeurs,
        dismissDuplicatePair,
        createInfrastructure,
        deleteInfrastructure,
        createProjectEvent,
        deleteProjectEvent,
        createFundingMechanism,
        deleteFundingMechanism,
        createSource,
        updateSource,
        deleteSource,
        createNews,
        deleteNews,
        resetToDemo,
        exportBackup,
        importBackup,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return context;
};
