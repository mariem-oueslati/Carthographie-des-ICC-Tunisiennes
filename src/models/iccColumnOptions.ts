export const ICC_COLUMN_OPTIONS = {
  secteur_icc: [
    "Architecture et Urbanisme",
    "Artisanat",
    "Arts numériques",
    "Arts du Spectacle",
    "Beaux-arts",
    "Cinéma et Audiovisuel ",
    "Communication",
    "Danse et Art Vivant",
    "Événementiel culturel",
    "Jeux vidéos / numérique créatif",
    "Livre/Edition",
    "Médias",
    "Mode",
    "Musique",
    "Patrimoine",
    "Photographie",
    "Publicité",
    "Théâtre",
    "Autre",
  ],
  type_acteur: [
    "Artiste/ indépendant",
    "Association / collectif culturel ou créatif",
    "Entreprise Privée",
    "Festival Culturel",
    "Institution publique / établissement culturel ",
    "Investisseur / Bailleur ",
    "Laboratoire de recherche",
    "Structure de formation / accompagnement / incubation",
    "Syndicat",
    "Autre",
    "Non renseigné",
  ],
  nature_juridique: [
    "Association/ ONG/ Fondation",
    "EI",
    "EPA (établissement public à caractère administratif)",
    "EPNA (établissement public à caractère non administratif)",
    "ESS",
    "Manifestation Culturelle",
    "SA",
    "SARL",
    "SUARL",
    "Non spécifié",
    "Autre",
  ],
  produit_service: [
    "Collection de mode",
    "Communication publicitaire",
    "Conseil et appui",
    "Design produit",
    "Distribution",
    "Equipement et matériel",
    "Exposition",
    "Festival",
    "Financement",
    "Musique",
    "œuvre d'Art",
    "Pièce de théâtre",
    "Politique publique",
    "Production",
    "Spectacle",
    "Spectacle Art vivant",
    "Autre",
    "Non renseigné",
  ],
  taille: [
    "1 à 4 salariés",
    "5 à 9 salariés",
    "10 à 49 salariés",
    "50 salariés ou plus",
    "Non spécifié",
  ],
  modele_eco: [
    "Billeterie",
    "Budget de l'Etat",
    "Commandes",
    "Cotisations / abonnement",
    "Financements de bailleurs / projets",
    "Frais d'inscription",
    "Plateforme numérique",
    "Sponsoring",
    "Subventions publiques",
    "Vente de produits",
    "Vente de services",
    "Autre",
    "Non renseigné",
  ],
  cible: [
    "Associations / ONG",
    "Chercheurs",
    "Enfants et jeunes",
    "Établissements éducatifs",
    "Étudiants",
    "Grand public",
    "Professionnels / entreprises",
    "Publics spécialisés",
    "Touristes / visiteurs",
    "Autre",
    "Non renseigné",
  ],
  perimetre_marche: [
    "Local",
    "Régional",
    "National",
    "International",
    "Marché numérique / plateformes en ligne",
  ],
} as const;

export const AUTRE = "Autre";
export const NSPEC = "Non renseigné";

export const ICC_CREATION_YEAR_OPTIONS = [
  ...Array.from({ length: new Date().getFullYear() - 1 - 1879 }, (_, index) =>
    String(new Date().getFullYear() - index),
  ),
  NSPEC,
];

// Types
export type SecteurActivite = (typeof ICC_COLUMN_OPTIONS.secteur_icc)[number];

export type TypeActeur = (typeof ICC_COLUMN_OPTIONS.type_acteur)[number];

export type NatureJuridique =
  (typeof ICC_COLUMN_OPTIONS.nature_juridique)[number];

export type ProduitService =
  (typeof ICC_COLUMN_OPTIONS.produit_service)[number];

export type TailleOrganisation = (typeof ICC_COLUMN_OPTIONS.taille)[number];

export type ModeleEconomique = (typeof ICC_COLUMN_OPTIONS.modele_eco)[number];

export type PublicCible = (typeof ICC_COLUMN_OPTIONS.cible)[number];

export type PerimetreMarche =
  (typeof ICC_COLUMN_OPTIONS.perimetre_marche)[number];

export type IccFilterColumn = keyof typeof ICC_COLUMN_OPTIONS;

const couleurTypeActeur: Record<string, string> = {
  "Artiste/ indépendant": "#7658d6",
  "Association / collectif culturel ou créatif": "#327f8b",
  "Entreprise Privée": "#b88728",
  "Festival Culturel": "#c04478",
  "Institution publique / établissement culturel": "#3976a8",
  "Investisseur / Bailleur": "#916800",
  "Laboratoire de recherche": "#3e9b88",
  "Structure de formation / accompagnement / incubation": "#d97735",
  Syndicat: "#910033",
  Autre: "#64748b",
  "Non renseigné": "#a1a1aa",
};

export const getTypeActeurCouleur = (typeActeur: string): string => {
  const normalizedType = typeActeur.trim().toLocaleLowerCase("fr");

  const entry = Object.entries(couleurTypeActeur).find(
    ([key]) => key.trim().toLocaleLowerCase("fr") === normalizedType,
  );

  return entry?.[1] ?? "#64748b";
};

const couleurNatureJuridique: Record<string, string> = {
  "Association/ ONG/ Fondation": "#327f8b",
  EI: "#b88728",
  "EPA (établissement public à caractère administratif)": "#5539b2",
  "EPNA (établissement public à caractère non administratif)": "#7658d6",
  ESS: "#3e9b88",
  "Manifestation Culturelle": "#c04478",
  SA: "#910033",
  SARL: "#3976a8",
  SUARL: "#d97735",
  "Non spécifié": "#a1a1aa",
  Autre: "#64748b",
};

export const getNatureJuridiqueCouleur = (natureJuridique: string): string => {
  const normalizedNature = natureJuridique.trim().toLocaleLowerCase("fr");

  const entry = Object.entries(couleurNatureJuridique).find(
    ([key]) => key.trim().toLocaleLowerCase("fr") === normalizedNature,
  );

  return entry?.[1] ?? "#64748b";
};

export const couleurSecteurICC: Record<string, string> = {
  "Architecture et Urbanisme": "#b65a45",
  Artisanat: "#b88728",
  "Arts numériques": "#7658d6",
  "Arts du Spectacle": "#c04478",
  "Beaux-arts": "#3e9b88",
  "Cinéma et Audiovisuel": "#910033",
  Communication: "#327f8b",
  "Danse et Art Vivant": "#554aa5",
  "Événementiel culturel": "#d97735",
  "Jeux vidéos / numérique créatif": "#d46b45",
  "Livre/Edition": "#3976a8",
  Médias: "#526b91",
  Mode: "#a43c69",
  Musique: "#5539b2",
  Patrimoine: "#916800",
  Photographie: "#477c9b",
  Publicité: "#3c9b65",
  Théâtre: "#3c1422",
  Autre: "#64748b",
};

export const getSecteurCouleur = (sector: string): string => {
  const normalizedSector = sector.trim().toLocaleLowerCase("fr");

  const entry = Object.entries(couleurSecteurICC).find(
    ([key]) => key.trim().toLocaleLowerCase("fr") === normalizedSector,
  );

  return entry?.[1] ?? "#64748b";
};

// Value utilities
export function splitIccValues(value: string | null | undefined): string[] {
  if (!value) return [];

  return [
    ...new Set(
      value
        .split(/[,;|\n]+/)
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  ];
}

export function normalizeIccOption(value: string): string {
  return value
    .trim()
    .toLocaleLowerCase("fr")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

export function canonicalizeIccValue(
  value: string | null | undefined,
  predefinedValues: readonly string[],
): string {
  if (!value?.trim()) return NSPEC;

  const normalizedValue = normalizeIccOption(value);

  const genericValue = predefinedValues.find(
    (option) =>
      (option === AUTRE || option === NSPEC) &&
      normalizeIccOption(option) === normalizedValue,
  );

  if (genericValue) return genericValue;

  const canonicalValue = predefinedValues.find(
    (option) =>
      option !== AUTRE &&
      option !== NSPEC &&
      normalizeIccOption(option) === normalizedValue,
  );

  return canonicalValue ?? AUTRE;
}

export function getCanonicalIccValues(
  value: string | null | undefined,
  predefinedValues: readonly string[],
  multiValue = false,
): string[] {
  if (!value?.trim()) return [NSPEC];

  const rawValues = multiValue ? splitIccValues(value) : [value];

  return [
    ...new Set(
      rawValues.map((rawValue) =>
        canonicalizeIccValue(rawValue, predefinedValues),
      ),
    ),
  ];
}

export function extractCreationYear(
  dateCreation: string | null | undefined,
): string | null {
  return dateCreation?.match(/\b\d{4}\b/)?.[0] ?? null;
}
