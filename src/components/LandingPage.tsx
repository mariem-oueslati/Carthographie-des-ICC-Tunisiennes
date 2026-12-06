import React from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  // BookOpen,
  Building2,
  ChevronDown,
  Compass,
  Database,
  Globe2,
  Layers3,
  MapPinned,
  Network,
  Search,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import "../landing-page.css";
import type { NavTab } from "../context/AppContext";

const features: {
  icon: LucideIcon;
  number: string;
  title: string;
  description: string;
  tag: string;
  tab: NavTab;
}[] = [
  {
    icon: Building2,
    number: "01",
    title: "Acteurs des ICC",
    description:
      "Explorez l’écosystème des organisations, entreprises, collectifs et professionnels des industries culturelles et créatives.",
    tag: "Annuaire de l’écosystème",
    tab: "acteurs",
  },
  {
    icon: MapPinned,
    number: "02",
    title: "Cartographie interactive",
    description:
      "Situez les acteurs et les dynamiques créatives sur le territoire tunisien grâce à une lecture géographique.",
    tag: "Lecture territoriale",
    tab: "map",
  },
  {
    icon: BarChart3,
    number: "03",
    title: "Analyse sectorielle",
    description:
      "Consultez les secteurs ICC et leurs caractéristiques pour mieux comprendre la diversité de l’écosystème.",
    tag: "Données & indicateurs",
    tab: "secteur_iccs",
  },
  {
    icon: Network,
    number: "04",
    title: "Intelligence & ressources",
    description:
      "Centralisez les informations utiles à l’observation, à la connaissance et à la mise en réseau des industries créatives.",
    tag: "Connaissance partagée",
    tab: "news",
  },
];

const sectors = [
  "Architecture",
  "Arts visuels",
  "Artisanat",
  "Cinéma & audiovisuel",
  "Design",
  "Édition & livre",
  "Jeu vidéo",
  "Musique",
  "Photographie",
  "Spectacle vivant",
  "Médias",
  "Mode",
];

interface LandingPageProps {
  onNavigate: (tab: NavTab) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onNavigate }) => {
  const scrollTo = (id: string) =>
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });

  return (
    <div className="wao-landing">
      <div>
        <section className="wao-hero" id="accueil">
          <div className="wao-hero-grid" />
          <div className="wao-hero-glow" />
          <div className="wao-hero-content">
            <div className="wao-eyebrow">
              <span /> OBSERVER · COMPRENDRE · CONNECTER
            </div>
            <h1>
              Le panorama des <em>industries culturelles</em> et créatives
              tunisiennes.
            </h1>
            <p className="wao-hero-copy">
              Wide Angle Observatory rassemble et met en perspective les données
              de l’écosystème ICC pour révéler ses acteurs, ses territoires et
              ses dynamiques.
            </p>
            <div className="wao-hero-actions">
              <button
                className="wao-button-primary"
                onClick={() => onNavigate("dashboard")}
              >
                Explorer l’observatoire <ArrowRight size={18} />
              </button>
              <button
                className="wao-button-quiet"
                onClick={() => scrollTo("apropos")}
              >
                Découvrir WAO <ChevronDown size={16} />
              </button>
            </div>
            <div className="wao-hero-note">
              <span className="wao-live-dot" />
              <span>Un observatoire dédié aux ICC en Tunisie</span>
            </div>
          </div>

          <div
            className="wao-hero-visual"
            aria-label="Visualisation abstraite des données de l'observatoire"
          >
            <div className="wao-orbit orbit-one" />
            <div className="wao-orbit orbit-two" />
            <div className="wao-orbit orbit-three" />
            <div className="wao-visual-center">
              <img src="/logowao.png" alt="" />
              <span>WAO</span>
              <small>WIDE ANGLE OBSERVATORY</small>
            </div>
            <div className="wao-float-card card-top">
              <Globe2 size={17} />
              <span>
                <b>Territoires</b>
                <small>Une lecture géographique</small>
              </span>
            </div>
            <div className="wao-float-card card-right">
              <Database size={17} />
              <span>
                <b>Données ICC</b>
                <small>Information structurée</small>
              </span>
            </div>
            <div className="wao-float-card card-bottom">
              <Layers3 size={17} />
              <span>
                <b>Écosystème</b>
                <small>Acteurs & secteurs</small>
              </span>
            </div>
            <div className="wao-visual-caption">
              TUNISIA · CREATIVE ECOSYSTEM
            </div>
          </div>
          <button
            className="wao-scroll-cue"
            onClick={() => scrollTo("apropos")}
            aria-label="Défiler vers le bas"
          >
            <span>FAIRE DÉFILER</span>
            <ChevronDown size={15} />
          </button>
        </section>

        <section className="wao-intro" id="apropos">
          <div className="wao-section-kicker">01 / À PROPOS</div>
          <div className="wao-intro-layout">
            <h2>
              Donner une vision
              <br />
              <em>plus large</em> de la création.
            </h2>
            <div className="wao-intro-text">
              <p>
                Les industries culturelles et créatives sont un écosystème
                riche, composé de métiers, de structures et de territoires
                multiples. WAO propose un espace de lecture commun pour mieux en
                comprendre les composantes.
              </p>
              <p>
                L’observatoire met à disposition des outils d’exploration et
                d’analyse pour faciliter l’accès à l’information et soutenir une
                connaissance partagée du secteur.
              </p>
              <button
                className="wao-text-link"
                onClick={() => scrollTo("explorer")}
              >
                Entrer dans la plateforme <ArrowUpRight size={16} />
              </button>
            </div>
          </div>
          <div className="wao-principles">
            <div>
              <Compass />
              <b>Observer</b>
              <span>Documenter l’écosystème ICC.</span>
            </div>
            <div>
              <Search />
              <b>Comprendre</b>
              <span>Lire les données et les tendances.</span>
            </div>
            <div>
              <Network />
              <b>Connecter</b>
              <span>Relier acteurs, secteurs et territoires.</span>
            </div>
          </div>
        </section>

        <section className="wao-explore" id="explorer">
          <div className="wao-section-kicker">02 / EXPLORER LA PLATEFORME</div>
          <div className="wao-section-heading">
            <div>
              <h2>
                Un écosystème.
                <br />
                <em>Plusieurs perspectives.</em>
              </h2>
            </div>
            <p>
              Des outils complémentaires pour découvrir les acteurs, explorer
              les territoires et mieux lire les réalités des industries
              culturelles et créatives.
            </p>
          </div>
          <div className="wao-feature-grid">
            {features.map(
              ({ icon: Icon, number, title, description, tag, tab }) => (
              <article className="wao-feature-card" key={number}>
                <div className="wao-feature-top">
                  <span>{number}</span>
                  <Icon size={23} />
                </div>
                <h3>{title}</h3>
                <p>{description}</p>
                <button
                  type="button"
                  className="wao-feature-bottom"
                  onClick={() => onNavigate(tab)}
                >
                  <span>{tag}</span>
                  <ArrowUpRight size={17} />
                </button>
              </article>
              ),
            )}
          </div>
          <div className="wao-explore-cta">
            <div>
              <Sparkles size={19} />
              <span>La connaissance de l’écosystème commence ici.</span>
            </div>
            <button
              className="wao-button-primary"
              onClick={() => onNavigate("dashboard")}
            >
              Accéder à la plateforme <ArrowRight size={17} />
            </button>
          </div>
        </section>

        <section className="wao-sectors" id="secteurs">
          <div className="wao-section-kicker">03 / CHAMPS D’OBSERVATION</div>
          <div className="wao-sectors-layout">
            <div>
              <h2>
                La créativité
                <br />a <em>plusieurs visages.</em>
              </h2>
              <p>
                Découvrez la diversité des domaines qui composent les industries
                culturelles et créatives.
              </p>
            </div>
            <div className="wao-sector-list">
              {sectors.map((sector, index) => (
                <div className="wao-sector-item" key={sector}>
                  <span>0{index + 1}</span>
                  <b>{sector}</b>
                  <ArrowUpRight size={15} />
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="wao-final-cta">
          <div className="wao-final-pattern" />
          <div className="wao-section-kicker">
            WIDE ANGLE OBSERVATORY · TUNISIA
          </div>
          <h2>
            Regarder l’écosystème
            <br />
            <em>sous un nouvel angle.</em>
          </h2>
          <p>
            Explorez les données, les acteurs et les dynamiques des industries
            culturelles et créatives tunisiennes.
          </p>
          <button
            className="wao-button-light"
            onClick={() => onNavigate("dashboard")}
          >
            Entrer dans l’observatoire <ArrowRight size={18} />
          </button>
        </section>
      </div>
    </div>
  );
};
