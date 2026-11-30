import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useMemo,
  useCallback,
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
  | "dashboard"
  | "map"
  | "acteurs"
  | "collect"
  | "import"
  | "sources"
  | "secteur_iccs"
  | "reports"
  | "news"
  | "ai-assistant"
  | "admin";

interface AppContextType {
  acteurs: HostedIccActeur[];
  infrastructures: Infrastructure[];
  projectsEvents: ProjectEvent[];
  fundingMechanisms: FundingMechanism[];
  sources: WebSource[];
  news: EcosystemNews[];
  loading: boolean;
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
  adminJwtToken: string;
  setAdminJwtToken: (token: string) => void;
  clearAdminJwtToken: () => void;
  checkBackendHealth: () => Promise<BackendHealthStatus>;
  migrateLocalToCentral: (options?: {
    forceDuplicateNames?: boolean;
  }) => Promise<MigrationReport>;
  refreshData: (options?: { silent?: boolean }) => Promise<void>;
  createActeur: (
    acteurData: HostedIccActeurUpdates,
    authorName?: string,
  ) => Promise<HostedIccActeur>;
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
  const [filterDemo, setFilterDemo] = useState<
    "all" | "real-only" | "demo-only"
  >("all");
  const qualityIssues: QualityIssue[] = [];
  const duplicateCandidates: DuplicateCandidatePair[] = [];
  const [activeTab, setActiveTab] = useState<NavTab>("dashboard");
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

  // Strict volatile RAM admin JWT session shared across economic & reporting views
  // Never persisted to localStorage, sessionStorage, or IndexedDB
  const [adminJwtToken, setAdminJwtTokenState] = useState<string>("");

  const setAdminJwtToken = useCallback((token: string) => {
    const clean = token ? token.trim() : "";
    setAdminJwtTokenState(clean);
  }, []);

  const clearAdminJwtToken = useCallback(() => {
    setAdminJwtTokenState("");
  }, []);

  // One-time startup purge of legacy icc_admin_key_cache without reading, transmitting, or reusing its value
  useEffect(() => {
    try {
      window.localStorage.removeItem("icc_admin_key_cache");
    } catch {
      // Ignore storage access errors in restricted contexts
    }
  }, []);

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
      prepareHostedActeur(acteurData),
    );
    await refreshData();
    return createdActeur;
  };

  const updateActeur = async (
    id: string | number,
    updates: HostedIccActeurUpdates,
    authorName = "Administrateur",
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
    const updatedActeur = await iccService.updateActeur(id, updates);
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
          console.log("Supabase ICC change detected:", payload);

          // Reload actors without displaying the initial loading state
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
        adminJwtToken,
        setAdminJwtToken,
        clearAdminJwtToken,
        checkBackendHealth,
        migrateLocalToCentral,
        refreshData,
        createActeur,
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
