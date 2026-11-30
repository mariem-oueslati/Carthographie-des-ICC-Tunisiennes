import type React from "react";
import { AppProvider, useApp } from "./context/AppContext";
import { Navigation } from "./components/Navigation";
import { DashboardPage } from "./pages/DashboardPage";
import { InteractiveMap } from "./components/InteractiveMap";
import { ActeursPage } from "./pages/ActeursPage";
//import { DataCollectionPage } from "./pages/DataCollectionPage";
// import { DataImportPage } from "./pages/DataImportPage";
// import { secteur_iccAnalysisPage } from "./pages/secteur_iccAnalysisPage";
// import { ReportsPage } from "./pages/ReportsPage";
// import { NewsPage } from "./pages/NewsPage";
// import { AiAssistantPage } from "./pages/AiAssistantPage";
// import { AdminPage } from "./pages/AdminPage";
import { ActeurDetailModal } from "./components/ActeurDetailModal";
import { Loader2 } from "lucide-react";

const AppContent: React.FC = () => {
  const {
    activeTab,
    filteredActeurs,
    selectedActeurForDetail,
    setSelectedActeurForDetail,
    loading,
    acteurLoadError,
    refreshData,
  } = useApp();

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center text-slate-300 p-6 space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-primary/10 text-primary flex items-center justify-center border border-primary/30 animate-pulse"></div>
        <div className="text-center space-y-1">
          <div className="text-sm font-bold text-white tracking-wider uppercase">
            WAO - Wide Angle Observatory
          </div>
          <div className="text-xs text-slate-500 flex items-center justify-center gap-2">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
            Chargement des acteurs hébergés dans Supabase...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans">
      {/* Navigation Header */}
      <Navigation />

      {/* Main Content Area */}
      <main className="flex-1 overflow-x-hidden">
        {acteurLoadError && (
          <div
            role="alert"
            className="mx-4 mt-4 rounded-lg border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900 sm:mx-6"
          >
            <p className="font-semibold">
              Impossible de charger les acteurs depuis Supabase.
            </p>
            <p className="mt-1">{acteurLoadError}</p>
            <button
              type="button"
              onClick={() => void refreshData()}
              className="mt-2 font-semibold underline"
            >
              Réessayer
            </button>
          </div>
        )}
        {activeTab === "dashboard" && <DashboardPage />}
        {activeTab === "map" && (
          <InteractiveMap
            acteurs={filteredActeurs}
            onSelectActeur={(acteur) => setSelectedActeurForDetail(acteur)}
          />
        )}
        {activeTab === "acteurs" && <ActeursPage />}
        {/* {activeTab === "collect" && <DataCollectionPage />}
        {activeTab === "import" && <DataImportPage />}
        {activeTab === "secteur_iccs" && <secteur_iccAnalysisPage />}
        {activeTab === "reports" && <ReportsPage />}
        {activeTab === "news" && <NewsPage />}
        {activeTab === "ai-assistant" && <AiAssistantPage />}
        {activeTab === "admin" && <AdminPage />} */}
      </main>

      {/*Modal Profile / Editor */}
      {selectedActeurForDetail && (
        <ActeurDetailModal
          key={selectedActeurForDetail.id}
          acteur={selectedActeurForDetail}
          onClose={() => setSelectedActeurForDetail(null)}
        />
      )}
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <AppContent />
    </AppProvider>
  );
}
