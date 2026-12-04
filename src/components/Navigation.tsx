import React from "react";
import { useApp } from "../context/AppContext";
import type { NavTab } from "../context/AppContext";
import {
  LayoutDashboard,
  Map,
  Building2,
  PlusCircle,
  FileSpreadsheet,
  Layers,
  FileText,
  Bell,
  Bot,
  Menu,
  X,
} from "lucide-react";

interface NavItem {
  id: NavTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: number | string;
  badgeColor?: string;
}

export const Navigation: React.FC = () => {
  const { activeTab, setActiveTab, isMenuOpen, setIsMenuOpen } = useApp();
  const navItems: NavItem[] = [
    { id: "dashboard", label: "Tableau de bord", icon: LayoutDashboard },
    {
      id: "map",
      label: "Cartographie",
      icon: Map,
    },
    {
      id: "acteurs",
      label: "Acteurs ICC",
      icon: Building2,
    },
    { id: "collect", label: "Collecte de données", icon: PlusCircle },
    { id: "import", label: "Importation fichiers", icon: FileSpreadsheet },
    { id: "secteur_iccs", label: "Analyse secteur_iccielle", icon: Layers },
    { id: "reports", label: "Rapports & Synthèses", icon: FileText },
    {
      id: "news",
      label: "Actualités & Veille",
      icon: Bell,
    },
    {
      id: "ai-assistant",
      label: "Assistant IA",
      icon: Bot,
    },
  ];

  return (
    <>
      <header className="bg-slate-950 border-b border-slate-800 sticky top-0 z-40">
        <div className="px-4 lg:px-6 h-16 flex items-center gap-4">
          <button
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            className="p-2 text-slate-400 hover:text-white rounded-lg shrink-0"
          >
            {isMenuOpen ? (
              <X className="w-5 h-5" />
            ) : (
              <Menu className="w-5 h-5" />
            )}
          </button>

          {/* Logo */}
          <button
            onClick={() => setActiveTab("dashboard")}
            className="flex items-center gap-2.5 shrink-0 text-left"
          >
            <img
              src="/logowao.png"
              className="h-10 w-auto object-contain"
              alt="WAO logo"
            />

            <div>
              <div className="text-sm font-black tracking-wider text-white whitespace-nowrap">
                WIDE ANGLE <span className="text-secondary">OBSERVATORY</span>
              </div>
              <div className="text-[10px] text-slate-400 hidden sm:block">
                Observatoire des Industries Culturelles & Créatives Tunisiennes
              </div>
            </div>
          </button>

          {/* Buttons */}
          <nav className="ml-auto flex items-center gap-4 sm:gap-6 lg:gap-8">
            {[
              { id: "dashboard", label: "Tableau de bord" },
              { id: "map", label: "Carte Interactive" },
              { id: "acteurs", label: "Acteurs ICC" },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as NavTab)}
                className={`text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors  ${
                  activeTab === item.id
                    ? "text-secondary"
                    : "text-black hover:text-secondary"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <div
        className={`fixed inset-0 z-50 transition-opacity duration-300 ${
          isMenuOpen
            ? "visible opacity-100"
            : "invisible opacity-0 pointer-events-none"
        }`}
      >
        <div
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={() => setIsMenuOpen(false)}
        />

        <aside
          className={`absolute left-0 top-0 bottom-0 w-72 max-w-[85vw]
          bg-slate-900 border-r border-slate-800
          flex flex-col justify-between overflow-y-auto p-4
          transition-transform duration-300 ${
            isMenuOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <img
                  src="/logowao.png"
                  style={{
                    height: "35px",
                    width: "auto",
                    objectFit: "contain",
                  }}
                  alt="WAO logo"
                />
                <span className="font-bold text-sm text-white">
                  Menu Principal
                </span>
              </div>

              <button
                onClick={() => setIsMenuOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveTab(item.id);
                      setIsMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-3 rounded-xl text-sm font-semibold transition-all ${
                      isActive
                        ? "bg-primary text-white"
                        : "text-primary hover:text-white hover:bg-primary"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-5 h-5" />
                      <span>{item.label}</span>
                    </div>

                    {item.badge !== undefined && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] bg-slate-950/60">
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* SIDEBAR FOOTER */}
          <div className="pt-4 border-t border-slate-800 text-[11px] text-slate-400 space-y-2">
            <div>WAO - Wide Angle Observatory</div>
            <div className="text-[10px] ">
              Ce projet est mené par les étudiants de la 4ème cohorte du Master
              Professionnel MEMICC de l'ESSECT
            </div>
          </div>
        </aside>
      </div>
    </>
  );
};
