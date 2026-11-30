import React, { useMemo, useState } from "react";
import { useApp } from "../context/AppContext";
import { EChartWrapper } from "../components/EChartWrapper";
import type { EChartsOption } from "echarts";
import {
  Users,
  Grid,
  CalendarCheck,
  AlertTriangle,
  PlusCircle,
  Map as MapIcon,
  FileSpreadsheet,
  ArrowRight,
} from "lucide-react";
import {
  canonicalizeIccValue,
  getCanonicalIccValues,
  getSecteurCouleur,
  getTypeActeurCouleur,
  getNatureJuridiqueCouleur,
  ICC_COLUMN_OPTIONS,
  ICC_CREATION_YEAR_OPTIONS,
  AUTRE,
  NSPEC,
  type IccFilterColumn,
} from "../models/iccColumnOptions";
import type { HostedIccActeur } from "../services/iccService";

const getPredefinedCategoryCounts = (
  acteurs: HostedIccActeur[],
  column: IccFilterColumn,
  multiValue = false,
) => {
  const options = ICC_COLUMN_OPTIONS[column] as readonly string[];
  const counts = new globalThis.Map(options.map((option) => [option, 0]));

  acteurs.forEach((acteur) => {
    const value = acteur[column];
    const categories = getCanonicalIccValues(
      typeof value === "string" ? value : null,
      options,
      multiValue,
    );
    categories.forEach((category) => {
      counts.set(category, (counts.get(category) ?? 0) + 1);
    });
  });

  return options.map((name) => ({ name, value: counts.get(name) ?? 0 }));
};

export const DashboardPage: React.FC = () => {
  const { filteredActeurs, acteurs, news, qualityIssues, setActiveTab } =
    useApp();

  const currentYear = new Date().getFullYear();

  const [startYear, setStartYear] = useState("1800");
  const [endYear, setEndYear] = useState(String(currentYear));

  const validYearRange =
    startYear !== "" && endYear !== "" && Number(startYear) <= Number(endYear);

  // Metrics
  const metrics = useMemo(() => {
    const total = filteredActeurs.length;
    const withAddress = filteredActeurs.filter((a) => a.adresse).length;
    const withContact = filteredActeurs.filter((a) => a.email || a.num).length;
    const withproduit_service = filteredActeurs.filter(
      (a) => a.produit_service,
    ).length;
    const demoCount = 0;
    const realCount = acteurs.length;

    // Distinct secteur_iccs represented
    const secteur_iccSet = new Set(
      filteredActeurs.flatMap((acteur) =>
        getCanonicalIccValues(
          acteur.secteur_icc,
          ICC_COLUMN_OPTIONS.secteur_icc,
          true,
        ).filter((sector) => sector !== AUTRE && sector !== NSPEC),
      ),
    );
    const coveredsecteur_iccsCount = secteur_iccSet.size;

    // Physical infrastructures / spaces / centers
    const infrastructuresCount = filteredActeurs.filter(
      (a) =>
        a.type_acteur === "Établissement public / Ministère / Centre" ||
        a.type_acteur === "Collectif d'artistes / Tiers-lieu" ||
        a.secteur_icc === "Tiers-lieux & Fablabs culturels" ||
        a.secteur_icc === "Patrimoine culturel & Musées",
    ).length;

    // Projects & events from news + ecosystem
    const eventsCount = news.length;

    return {
      total,
      withAddress,
      withContact,
      withproduit_service,
      demoCount,
      realCount,
      coveredsecteur_iccsCount,
      infrastructuresCount,
      eventsCount,
    };
  }, [filteredActeurs, acteurs, news]);

  // Chart 1: Acteurs by secteur_icc
  const secteur_iccChartOption = useMemo<EChartsOption>(() => {
    const data = getPredefinedCategoryCounts(
      filteredActeurs,
      "secteur_icc",
      true,
    )
      .filter(({ value }) => value > 0)
      .sort((a, b) => a.value - b.value)
      .map(({ name, value }) => ({
        name,
        fullName: name,
        value,
        itemStyle: {
          color: getSecteurCouleur(name),
        },
      }));

    return {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "axis",
        axisPointer: { type: "shadow" },
        formatter: (params) => {
          const item = Array.isArray(params) ? params[0] : params;
          if (typeof item !== "object" || item === null) return "";
          const name = "name" in item ? String(item.name) : "";
          const value = "value" in item ? String(item.value) : "0";

          return `<div style="font-size:12px; font-weight:600;">${name}</div><div style="color:#5539b2;">${value} acteurs enregistrés</div>`;
        },
      },
      grid: {
        left: "3%",
        right: "4%",
        bottom: "3%",
        top: "6%",
        containLabel: true,
      },
      xAxis: {
        type: "value",
        axisLine: { lineStyle: { color: "#d7d1da" } },
        splitLine: { lineStyle: { color: "#e7e3e9" } },
        axisLabel: { color: "#655d69" },
      },
      yAxis: {
        type: "category",
        data: data.map((d) => d.name),
        axisLine: { lineStyle: { color: "#d7d1da" } },
        axisLabel: { color: "#655d69", fontSize: 11 },
      },
      series: [
        {
          name: "Acteurs",
          type: "bar",
          data,
          barWidth: "60%",
          itemStyle: {
            borderRadius: [0, 4, 4, 0],
          },
        },
      ],
    };
  }, [filteredActeurs]);

  // Chart 2:  distribution par taille
  const organizationSizeChartOption = useMemo<EChartsOption>(() => {
    const categories = getPredefinedCategoryCounts(
      filteredActeurs,
      "taille",
    ).filter(({ value }) => value > 0);

    return {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "item",
        formatter: "{b}: <b>{c}</b> acteurs",
      },
      grid: {
        left: "3%",
        right: "4%",
        bottom: "12%",
        top: "10%",
        containLabel: true,
      },
      xAxis: {
        type: "category",
        data: categories.map((category) => category.name),
        axisLine: { lineStyle: { color: "#d7d1da" } },
        axisLabel: { color: "#3f3945", rotate: 30, fontSize: 11 },
      },
      yAxis: {
        type: "value",
        splitLine: { lineStyle: { color: "#e7e3e9" } },
        axisLabel: { color: "#655d69" },
      },
      series: [
        {
          type: "bar",
          data: categories.map((category) => category.value),
          itemStyle: {
            color: "#5539b2",
            borderRadius: [4, 4, 0, 0],
          },
        },
      ],
    };
  }, [filteredActeurs]);

  // Graphique 3 : Répartition par type d'acteur
  const orgTypeChartOption = useMemo<EChartsOption>(() => {
    const categories = getPredefinedCategoryCounts(
      filteredActeurs,
      "type_acteur",
    ).filter(({ value }) => value > 0);

    const data = categories.map(({ name, value }) => ({
      name,
      value,
      itemStyle: {
        color: getTypeActeurCouleur(name),
      },
    }));

    return {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "item",
        formatter: "{b}: {c} ({d}%)",
      },
      legend: {
        type: "scroll",
        orient: "vertical",
        right: "0%",
        top: "middle",
        width: "30%",
        itemGap: 3,
        formatter: (name: string) => name,
        textStyle: { color: "#3f3945", fontSize: 11 },
      },
      series: [
        {
          name: "Type d'acteur",
          type: "pie",
          radius: ["32%", "55%"],
          center: ["20%", "50%"],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 6,
            borderColor: "#ffffff",
            borderWidth: 2,
          },
          label: { show: false },
          labelLine: { show: false },
          emphasis: {
            scale: false,
            label: { show: false },
            labelLine: { show: false },
          },
          data,
        },
      ],
    };
  }, [filteredActeurs]);

  // Chart 4: nature juridique
  // Graphique 4 : Répartition par nature juridique
  const nature_juridiqueChartOption = useMemo<EChartsOption>(() => {
    const categories = getPredefinedCategoryCounts(
      filteredActeurs,
      "nature_juridique",
    ).filter(({ value }) => value > 0);

    const data = categories.map(({ name, value }) => ({
      name,
      value,
      itemStyle: {
        color: getNatureJuridiqueCouleur(name),
      },
    }));

    return {
      backgroundColor: "transparent",
      tooltip: {
        trigger: "item",
        formatter: "{b}: {c} ({d}%)",
      },
      series: [
        {
          name: "Nature juridique",
          type: "pie",
          radius: "65%",
          center: ["50%", "50%"],
          data,
          label: {
            color: "#3f3945",
            fontSize: 11,
            formatter: "{b}: {c}",
          },
        },
      ],
    };
  }, [filteredActeurs]);

  // Chart 5: acteur creation dates
  const collectionTimelineOption = useMemo<EChartsOption>(() => {
    const creationCounts = new globalThis.Map(
      ICC_CREATION_YEAR_OPTIONS.map((year) => [year, 0]),
    );

    filteredActeurs.forEach((acteur) => {
      const rawYear = acteur.date_creation?.match(/\d{4}/)?.[0] ?? null;

      const year = rawYear
        ? canonicalizeIccValue(rawYear, ICC_CREATION_YEAR_OPTIONS)
        : NSPEC;

      creationCounts.set(year, (creationCounts.get(year) ?? 0) + 1);
    });

    // Filter years according to the selected interval.
    const years = validYearRange
      ? ICC_CREATION_YEAR_OPTIONS.filter((year) => year !== NSPEC)
          .filter((year) => {
            const numericYear = Number(year);

            return (
              numericYear >= Number(startYear) && numericYear <= Number(endYear)
            );
          })
          .slice()
          .reverse()
      : [];

    const values = years.map((year) => creationCounts.get(year) ?? 0);

    return {
      backgroundColor: "transparent",

      tooltip: {
        trigger: "axis",
      },

      grid: {
        left: "3%",
        right: "4%",
        bottom: "8%",
        top: "12%",
        containLabel: true,
      },

      xAxis: {
        type: "category",
        data: years,

        axisLine: {
          lineStyle: {
            color: "#d7d1da",
          },
        },

        axisLabel: {
          color: "#655d69",
        },
      },

      yAxis: {
        type: "value",
        minInterval: 1,

        splitLine: {
          lineStyle: {
            color: "#e7e3e9",
          },
        },

        axisLabel: {
          color: "#655d69",
        },
      },

      series: [
        {
          name: "Acteurs créés",
          type: "line",
          smooth: true,

          data: values,

          lineStyle: {
            color: "#5539b2",
            width: 3,
          },

          itemStyle: {
            color: "#5539b2",
          },

          showSymbol: true,
          symbolSize: 7,
        },
      ],
    };
  }, [filteredActeurs, startYear, endYear, validYearRange]);

  return (
    <div className="w-full max-w-none p-6 space-y-6">
      {/* Header Banner & Demo data separation */}
      <div className="bg-white border border-slate-700/80 rounded-2xl p-6 shadow-xl relative overflow-hidden">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-radial from-primary/10 via-transparent to-transparent pointer-events-none" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
          <div>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-primary tracking-tight">
              Tableau de bord de veille & cartographie
            </h1>
            <p className="text-black text-sm mt-1 max-w-2xl">
              Indicateurs statistiques consolidés sur les infrastructures
              culturelles, entreprises créatives, associations et collectifs
              répertoriés à travers les 24 gouvernorats tunisiens.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {/* Total Acteurs */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase">Acteurs ICC</span>
            <Users className="w-4 h-4 text-primary" />
          </div>
          <div className="text-2xl font-black text-white">{metrics.total}</div>
          <div className="text-[11px] text-primary/90 mt-1 font-medium">
            Répertoriés
          </div>
        </div>

        {/* ICC secteur_iccs */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase">
              Secteurs ICC
            </span>
            <Grid className="w-4 h-4 text-secondary" />
          </div>
          <div className="text-2xl font-black text-white">
            {metrics.coveredsecteur_iccsCount} /{" "}
            {ICC_COLUMN_OPTIONS.secteur_icc.length - 2}
          </div>
          <div className="text-[11px] text-secondary/90 mt-1 font-medium">
            Actifs en Tunisie
          </div>
        </div>

        {/* Infrastructures
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase">
              Infrastructures
            </span>
            <Building className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-white">
            {metrics.infrastructuresCount}
          </div>
          <div className="text-[11px] text-amber-400/90 mt-1 font-medium">
            Lieux physiques
          </div>
        </div> */}

        {/* Projects & Events */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase">
              Projets & Veille
            </span>
            <CalendarCheck className="w-4 h-4 text-purple-400" />
          </div>
          <div className="text-2xl font-black text-white">
            {metrics.eventsCount}
          </div>
          <div className="text-[11px] text-purple-400/90 mt-1 font-medium">
            Appels & festivals
          </div>
        </div>

        {/* Records with an adresse */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase">
              Avec adresse
            </span>
            <MapIcon className="w-4 h-4 text-accent" />
          </div>
          <div className="text-2xl font-black text-accent">
            {metrics.withAddress}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 font-medium">
            Valeur présente dans adresse
          </div>
        </div>

        {/* Records with contact information
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase">
              Avec contact
            </span>
            <CheckCircle2 className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-2xl font-black text-amber-400">
            {metrics.withContact}
          </div>
          <div className="text-[11px] text-slate-400 mt-1 font-medium">
            Email ou téléphone renseigné
          </div>
        </div>
       */}
      </div>
      {/* Quick Action Shortcuts */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        <button
          onClick={() => setActiveTab("map")}
          className="flex items-center justify-between p-3.5 bg-slate-800/70 hover:bg-slate-800 border border-slate-700 rounded-xl text-left transition-all group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/20 text-primary flex items-center justify-center">
              <MapIcon className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-white group-hover:text-primary">
                Carte Interactive
              </div>
              <div className="text-[11px] text-slate-400">
                Visualiser les acteurs par région
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-primary transition-transform group-hover:translate-x-1" />
        </button>

        <button
          onClick={() => setActiveTab("collect")}
          className="flex items-center justify-between p-3.5 bg-slate-800/70 hover:bg-slate-800 border border-slate-700 rounded-xl text-left transition-all group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-accent/20 text-accent flex items-center justify-center">
              <PlusCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-white group-hover:text-emerald-300">
                Nouvel Acteur
              </div>
              <div className="text-[11px] text-slate-400">
                Enregistrer une contribution
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-accent transition-transform group-hover:translate-x-1" />
        </button>

        <button
          onClick={() => setActiveTab("import")}
          className="flex items-center justify-between p-3.5 bg-slate-800/70 hover:bg-slate-800 border border-slate-700 rounded-xl text-left transition-all group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-cyan-500/20 text-secondary flex items-center justify-center">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-white group-hover:text-secondary">
                Importer Excel / CSV
              </div>
              <div className="text-[11px] text-slate-400">
                Chargement en masse avec mapping
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-secondary transition-transform group-hover:translate-x-1" />
        </button>

        <button
          onClick={() => setActiveTab("admin")}
          className="flex items-center justify-between p-3.5 bg-slate-800/70 hover:bg-slate-800 border border-slate-700 rounded-xl text-left transition-all group"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-white group-hover:text-amber-300">
                Qualité des Données
              </div>
              <div className="text-[11px] text-slate-400">
                {qualityIssues.length} anomalies détectées
              </div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-amber-400 transition-transform group-hover:translate-x-1" />
        </button>
      </div>

      {/* Interactive Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Acteurs par secteur */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Acteurs par Secteur ICC
              </h3>
            </div>
            <span className="text-xs text-primary font-semibold">
              {metrics.total} acteurs
            </span>
          </div>
          <EChartWrapper
            option={secteur_iccChartOption}
            style={{ height: "340px" }}
          />
        </div>

        {/* Distribution : Taille */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 shadow-lg">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Répartition par taille d'organisation
              </h3>
              <p className="text-xs text-slate-400">Acteurs selon la taille</p>
            </div>
          </div>
          <EChartWrapper
            option={organizationSizeChartOption}
            style={{ height: "340px" }}
          />
        </div>
      </div>

      {/* Interactive Charts Row 2 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Acteurs by Org Type */}
        <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 shadow-lg">
          <div className="mb-2">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Typologie d'Organisations
            </h3>
          </div>
          <EChartWrapper
            option={orgTypeChartOption}
            style={{ height: "320px" }}
          />
        </div>

        <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 shadow-lg">
          <div className="mb-2">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Nature juridique
            </h3>
          </div>
          <EChartWrapper
            option={nature_juridiqueChartOption}
            style={{ height: "280px" }}
          />
        </div>
      </div>

      {/* Data Collection Timeline */}
      <div className="bg-slate-800/80 border border-slate-700/80 rounded-2xl p-5 shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-4">
          <div>
            <h3 className="text-sm font-bold text-white uppercase tracking-wider">
              Acteurs par année de création
            </h3>

            <p className="text-xs text-slate-400 mt-1">
              Évolution du nombre d'acteurs selon leur année de création
            </p>
          </div>

          {/* Year interval filter */}
          <div className="flex flex-wrap items-end gap-3">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="start-year"
                className="text-xs text-slate-400 font-medium"
              >
                Année de début
              </label>

              <input
                id="start-year"
                type="number"
                min="1800"
                max={currentYear}
                value={startYear}
                onChange={(e) => setStartYear(e.target.value)}
                className="w-28 rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-white focus:outline-none focus:border-primary"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="end-year"
                className="text-xs text-slate-400 font-medium"
              >
                Année de fin
              </label>

              <input
                id="end-year"
                type="number"
                min="1800"
                max={currentYear}
                value={endYear}
                onChange={(e) => setEndYear(e.target.value)}
                className="w-28 rounded-lg border border-slate-600 bg-slate-900 px-3 py-2 text-sm text-white focus:outline-none focus:border-primary"
              />
            </div>

            <button
              type="button"
              onClick={() => {
                setStartYear("1800");
                setEndYear(String(currentYear));
              }}
              className="rounded-lg border border-slate-600 px-3 py-2 text-xs text-slate-300 hover:bg-slate-700 transition-colors"
            >
              Réinitialiser
            </button>
          </div>
        </div>

        {!validYearRange && (
          <p className="text-xs text-red-400 mb-3">
            L'année de début doit être inférieure ou égale à l'année de fin.
          </p>
        )}

        <EChartWrapper
          option={collectionTimelineOption}
          style={{ height: "300px" }}
        />
      </div>
    </div>
  );
};
