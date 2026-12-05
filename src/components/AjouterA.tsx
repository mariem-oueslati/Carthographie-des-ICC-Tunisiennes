import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Save,
  Upload,
  X,
} from "lucide-react";
import { useApp } from "../context/AppContext";
import {
  ICC_COLUMN_OPTIONS,
  normalizeIccOption,
  splitIccValues,
} from "../models/iccColumnOptions";
import type { HostedIccActeur } from "../services/iccService";

type ActeurFormData = Omit<HostedIccActeur, "id">;

const REQUIRED_ACTOR_FIELDS = [
  "nom_officiel",
  "secteur_icc",
  "type_acteur",
  "nature_juridique",
  "date_creation",
  "email",
  "num",
  "produit_service",
  "taille",
  "modele_eco",
  "cible",
  "perimetre_marche",
  "adresse",
] as const;

type RequiredActorField = (typeof REQUIRED_ACTOR_FIELDS)[number];
type CategoryField = Exclude<
  RequiredActorField,
  "nom_officiel" | "date_creation" | "email" | "num" | "adresse"
>;

const REQUIRED_FIELD_LABELS: Record<RequiredActorField, string> = {
  nom_officiel: "Nom officiel",
  secteur_icc: "Secteur ICC",
  type_acteur: "Type d’acteur",
  nature_juridique: "Nature juridique",
  date_creation: "Date de création",
  email: "E-mail",
  num: "Téléphone",
  produit_service: "Produit ou service",
  taille: "Taille de la structure",
  modele_eco: "Modèle économique",
  cible: "Public cible",
  perimetre_marche: "Périmètre du marché",
  adresse: "Adresse",
};

const CATEGORY_FIELDS: readonly CategoryField[] = [
  "secteur_icc",
  "type_acteur",
  "nature_juridique",
  "produit_service",
  "taille",
  "modele_eco",
  "cible",
  "perimetre_marche",
];

const CSV_HEADERS = [
  "nom_officiel",
  "accronyme",
  "secteur_icc",
  "type_acteur",
  "nature_juridique",
  "date_creation",
  "produit_service",
  "taille",
  "modele_eco",
  "cible",
  "perimetre_marche",
  "email",
  "num",
  "adresse",
  "sources",
] as const;

interface CsvRawRow {
  line: number;
  cells: string[];
}

interface CsvRowIssue {
  line: number;
  name: string;
  message: string;
}

interface CsvPreview {
  fileName: string;
  totalRows: number;
  validRows: Array<{ line: number; acteur: ActeurFormData }>;
  invalidRows: CsvRowIssue[];
  duplicateRows: CsvRowIssue[];
}

interface CsvImportResult {
  imported: number;
  duplicates: number;
  firstActeur: HostedIccActeur | null;
}

const createInitialForm = (): ActeurFormData => ({
  nom_officiel: "",
  accronyme: null,
  type_acteur: null,
  nature_juridique: null,
  date_creation: null,
  produit_service: null,
  taille: null,
  secteur_icc: "",
  modele_eco: null,
  cible: null,
  perimetre_marche: null,
  email: null,
  num: null,
  adresse: null,
  sources: null,
  latitude: null,
  longitude: null,
  geo_precision: "unknown",
  validation_status: "En attente",
});

const normalizeActorName = (name: string) =>
  normalizeIccOption(name.trim().replace(/\s+/g, " "));

const isValidCreationDate = (value: string) => {
  if (/^\d{4}$/.test(value)) return true;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const [, year, month, day] = match;
  const date = new Date(`${year}-${month}-${day}T00:00:00.000Z`);
  return (
    date.getUTCFullYear() === Number(year) &&
    date.getUTCMonth() + 1 === Number(month) &&
    date.getUTCDate() === Number(day)
  );
};

const detectCsvDelimiter = (text: string) => {
  const counts = { ",": 0, ";": 0, "\t": 0 };
  let inQuotes = false;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '"') {
      if (inQuotes && text[index + 1] === '"') {
        index += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (!inQuotes && (character === "\n" || character === "\r")) {
      break;
    } else if (!inQuotes && character in counts) {
      counts[character as keyof typeof counts] += 1;
    }
  }

  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
};

const getOptions = (values: readonly string[]) => [
  ...new Set(
    values
      .map((value) => value.trim())
      .filter((value) => value && value !== "Non renseigné"),
  ),
];

const normalizeCsvCategory = (rawValue: string, options: readonly string[]) => {
  // Remove accidental wrapping quotes and normalize whitespace.
  const cleanedValue = rawValue
    .trim()
    .replace(/^"(.*)"$/s, "$1")
    .trim();

  // Split cells containing multiple selections.
  const values = splitIccValues(cleanedValue);

  const availableOptions = getOptions(options);

  const canonicalValues = values.map((value) => {
    const cleanedOption = value.trim();

    return availableOptions.find(
      (option) =>
        normalizeIccOption(option) === normalizeIccOption(cleanedOption),
    );
  });

  const invalidValues = values.filter((_, index) => !canonicalValues[index]);

  return {
    value: canonicalValues.every(Boolean)
      ? [...new Set(canonicalValues)].join(", ")
      : null,
    invalidValues,
  };
};

const parseCsvRows = (text: string): CsvRawRow[] => {
  const delimiter = detectCsvDelimiter(text);
  const rows: CsvRawRow[] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let line = 1;
  let rowLine = 1;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (inQuotes) {
      if (character === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (character === '"') {
        inQuotes = false;
      } else {
        field += character;
        if (character === "\n") line += 1;
      }
      continue;
    }

    if (character === '"' && field.length === 0) {
      inQuotes = true;
    } else if (character === delimiter) {
      row.push(field);
      field = "";
    } else if (character === "\n" || character === "\r") {
      row.push(field);
      if (row.some((cell) => cell.trim()))
        rows.push({ line: rowLine, cells: row });
      row = [];
      field = "";
      if (character === "\r" && text[index + 1] === "\n") index += 1;
      line += 1;
      rowLine = line;
    } else {
      field += character;
    }
  }

  if (inQuotes)
    throw new Error("Le CSV contient un champ entre guillemets non fermé.");
  row.push(field);
  if (row.some((cell) => cell.trim())) rows.push({ line: rowLine, cells: row });
  return rows;
};

const parseCsvActors = (
  text: string,
  fileName: string,
  existingNames: Set<string>,
): CsvPreview => {
  const rows = parseCsvRows(text.replace(/^\uFEFF/, ""));
  if (rows.length < 2) {
    throw new Error("Le fichier CSV ne contient aucune ligne de données.");
  }

  const headers = rows[0].cells.map((header) =>
    header.trim().toLocaleLowerCase("fr"),
  );
  const duplicateHeaders = headers.filter(
    (header, index) => header && headers.indexOf(header) !== index,
  );
  if (duplicateHeaders.length > 0) {
    throw new Error(
      `Les en-têtes sont en double : ${[...new Set(duplicateHeaders)].join(", ")}.`,
    );
  }

  const headerIndexes = new Map(
    headers.map((header, index) => [header, index]),
  );
  const missingHeaders = REQUIRED_ACTOR_FIELDS.filter(
    (field) => !headerIndexes.has(field),
  );
  if (missingHeaders.length > 0) {
    throw new Error(
      `Colonnes obligatoires manquantes : ${missingHeaders.join(", ")}. Téléchargez le modèle CSV pour vérifier les en-têtes.`,
    );
  }

  const validRows: CsvPreview["validRows"] = [];
  const invalidRows: CsvRowIssue[] = [];
  const duplicateRows: CsvRowIssue[] = [];
  const namesInFile = new Set<string>();

  for (const rawRow of rows.slice(1)) {
    const getValue = (column: string) => {
      const columnIndex = headerIndexes.get(column);
      return columnIndex === undefined
        ? ""
        : (rawRow.cells[columnIndex] ?? "").trim();
    };
    const acteur = createInitialForm();
    const errors: string[] = [];

    if (rawRow.cells.length !== headers.length) {
      errors.push(
        `La ligne contient ${rawRow.cells.length} colonnes au lieu de ${headers.length}.`,
      );
    }

    for (const field of REQUIRED_ACTOR_FIELDS) {
      if (!getValue(field)) {
        errors.push(`${REQUIRED_FIELD_LABELS[field]} est obligatoire.`);
      }
    }

    acteur.nom_officiel = getValue("nom_officiel");
    acteur.accronyme = getValue("accronyme") || null;
    acteur.date_creation = getValue("date_creation") || null;
    acteur.email = getValue("email") || null;
    acteur.num = getValue("num") || null;
    acteur.adresse = getValue("adresse") || null;
    acteur.sources = getValue("sources") || null;

    for (const field of CATEGORY_FIELDS) {
      const rawValue = getValue(field);
      if (!rawValue) continue;

      const result = normalizeCsvCategory(rawValue, ICC_COLUMN_OPTIONS[field]);

      if (result.invalidValues.length > 0) {
        errors.push(
          `${REQUIRED_FIELD_LABELS[field]} : valeurs non prédéfinies : ${result.invalidValues.join(", ")}.`,
        );
      } else {
        acteur[field] = result.value;
      }
    }

    if (acteur.date_creation && !isValidCreationDate(acteur.date_creation)) {
      errors.push("Date de création invalide (utilisez AAAA ou AAAA-MM-JJ).");
    }
    if (acteur.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(acteur.email)) {
      errors.push("Format d’e-mail invalide.");
    }

    if (errors.length > 0) {
      invalidRows.push({
        line: rawRow.line,
        name: acteur.nom_officiel || "Sans nom",
        message: [...new Set(errors)].join(" "),
      });
      continue;
    }

    const normalizedName = normalizeActorName(acteur.nom_officiel ?? "");
    if (existingNames.has(normalizedName) || namesInFile.has(normalizedName)) {
      duplicateRows.push({
        line: rawRow.line,
        name: acteur.nom_officiel ?? "Sans nom",
        message: "Nom déjà présent, ligne ignorée.",
      });
      continue;
    }

    namesInFile.add(normalizedName);
    validRows.push({ line: rawRow.line, acteur });
  }

  return {
    fileName,
    totalRows: rows.length - 1,
    validRows,
    invalidRows,
    duplicateRows,
  };
};

const inputClass =
  "w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/10";

interface TextFieldProps {
  id: string;
  label: string;
  value: string | number | null | undefined;
  onChange: (value: string) => void;
  type?: "text" | "email" | "date";
  placeholder?: string;
  required?: boolean;
  error?: string;
}

const TextField: React.FC<TextFieldProps> = ({
  id,
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required = false,
  error,
}) => (
  <div className="space-y-1.5">
    <label htmlFor={id} className="block text-sm font-semibold text-slate-700">
      {label}
      {required && <span className="ml-1 text-primary">*</span>}
    </label>
    <input
      id={id}
      type={type}
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      required={required}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${id}-error` : undefined}
      className={`${inputClass} ${error ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100" : ""}`}
    />
    {error && (
      <p id={`${id}-error`} className="text-xs font-medium text-rose-700">
        {error}
      </p>
    )}
  </div>
);

interface SelectFieldProps {
  id: string;
  label: string;
  value: string | null;
  options: readonly string[];
  onChange: (value: string | null) => void;
  placeholder?: string;
  required?: boolean;
  error?: string;
}

const SelectField: React.FC<SelectFieldProps> = ({
  id,
  label,
  value,
  options,
  onChange,
  placeholder = "Non renseigné",
  required = false,
  error,
}) => (
  <div className="space-y-1.5">
    <label htmlFor={id} className="block text-sm font-semibold text-slate-700">
      {label}
      {required && <span className="ml-1 text-primary">*</span>}
    </label>
    <select
      id={id}
      value={value ?? ""}
      onChange={(event) => onChange(event.target.value || null)}
      required={required}
      aria-invalid={Boolean(error)}
      aria-describedby={error ? `${id}-error` : undefined}
      className={`${inputClass} ${error ? "border-rose-400 focus:border-rose-500 focus:ring-rose-100" : ""}`}
    >
      <option value="">{placeholder}</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
    {error && (
      <p id={`${id}-error`} className="text-xs font-medium text-rose-700">
        {error}
      </p>
    )}
  </div>
);

interface AjouterAProps {
  onClose: () => void;
}

export const AjouterA: React.FC<AjouterAProps> = ({ onClose }) => {
  const { acteurs, createActeur, createActeurs, setSelectedActeurForDetail } =
    useApp();
  const [mode, setMode] = useState<"manual" | "csv">("manual");
  const [formData, setFormData] = useState<ActeurFormData>(createInitialForm);
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isReadingCsv, setIsReadingCsv] = useState(false);
  const [csvPreview, setCsvPreview] = useState<CsvPreview | null>(null);
  const [csvError, setCsvError] = useState("");
  const [csvImportResult, setCsvImportResult] =
    useState<CsvImportResult | null>(null);
  const [createdActeur, setCreatedActeur] = useState<HostedIccActeur | null>(
    null,
  );

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isSubmitting, onClose]);

  const updateField = <K extends keyof ActeurFormData>(
    field: K,
    value: ActeurFormData[K],
  ) => {
    setFormData((previous) => ({ ...previous, [field]: value }));
  };

  const closeIfIdle = () => {
    if (!isSubmitting) onClose();
  };

  const validate = () => {
    const errors: Record<string, string> = {};
    for (const field of REQUIRED_ACTOR_FIELDS) {
      if (!String(formData[field] ?? "").trim()) {
        errors[field] = `${REQUIRED_FIELD_LABELS[field]} est obligatoire.`;
      }
    }
    if (
      formData.date_creation &&
      !isValidCreationDate(formData.date_creation.trim())
    ) {
      errors.date_creation =
        "Utilisez une année (AAAA) ou une date au format AAAA-MM-JJ.";
    }
    if (
      formData.email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())
    ) {
      errors.email = "Saisissez une adresse e-mail valide.";
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError("");
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const created = await createActeur({
        ...formData,
        nom_officiel: (formData.nom_officiel ?? "").trim(),
        accronyme: formData.accronyme?.trim() || null,
        type_acteur: formData.type_acteur?.trim() || null,
        nature_juridique: formData.nature_juridique?.trim() || null,
        date_creation: formData.date_creation || null,
        produit_service: formData.produit_service?.trim() || null,
        taille: formData.taille?.trim() || null,
        secteur_icc: formData.secteur_icc?.trim() || null,
        modele_eco: formData.modele_eco?.trim() || null,
        cible: formData.cible?.trim() || null,
        perimetre_marche: formData.perimetre_marche?.trim() || null,
        email: formData.email?.trim() || null,
        num: formData.num?.trim() || null,
        adresse: formData.adresse?.trim() || null,
        sources: formData.sources?.trim() || null,
        validation_status: "En attente",
      });
      setCreatedActeur(created);
    } catch (error) {
      console.error("Erreur lors de la création de l'acteur ICC :", error);
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Impossible d'enregistrer cet acteur. Réessayez.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCsvFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setCsvPreview(null);
    setCsvError("");
    setCsvImportResult(null);
    setIsReadingCsv(true);
    try {
      if (!file.name.toLocaleLowerCase("fr").endsWith(".csv")) {
        throw new Error("Choisissez un fichier au format .csv.");
      }

      const existingNames = new Set(
        acteurs
          .map((acteur) => normalizeActorName(acteur.nom_officiel ?? ""))
          .filter(Boolean),
      );
      const buffer = await file.arrayBuffer();

      let csvText: string;

      try {
        // First try UTF-8.
        csvText = new TextDecoder("utf-8", {
          fatal: true,
        }).decode(buffer);
      } catch {
        // Fallback for older Windows-encoded CSV files.
        csvText = new TextDecoder("windows-1252").decode(buffer);
      }

      setCsvPreview(parseCsvActors(csvText, file.name, existingNames));
    } catch (error) {
      setCsvError(
        error instanceof Error
          ? error.message
          : "Impossible de lire ce fichier CSV.",
      );
    } finally {
      setIsReadingCsv(false);
    }
  };

  const handleCsvImport = async () => {
    if (
      !csvPreview ||
      csvPreview.invalidRows.length > 0 ||
      csvPreview.validRows.length === 0
    ) {
      return;
    }

    setCsvError("");
    setIsSubmitting(true);
    try {
      const created = await createActeurs(
        csvPreview.validRows.map(({ acteur }) => ({
          ...acteur,
          validation_status: "En attente",
        })),
      );
      setCsvImportResult({
        imported: created.length,
        duplicates: csvPreview.duplicateRows.length,
        firstActeur: created[0] ?? null,
      });
    } catch (error) {
      console.error("Erreur lors de l’import CSV des acteurs ICC :", error);
      setCsvError(
        error instanceof Error
          ? error.message
          : "Impossible d’importer ce fichier. Réessayez.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDownloadTemplate = () => {
    const csv = `\uFEFF${CSV_HEADERS.join(";")}\r\n`;
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "modele_acteurs_icc.csv";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  const handleAddAnother = () => {
    setFormData(createInitialForm());
    setFormErrors({});
    setSubmitError("");
    setCreatedActeur(null);
  };

  const handleResetCsv = () => {
    setCsvPreview(null);
    setCsvError("");
    setCsvImportResult(null);
  };

  const csvPreviewRows = csvPreview
    ? [
        ...csvPreview.validRows.map(({ line, acteur }) => ({
          line,
          name: acteur.nom_officiel ?? "Sans nom",
          sector: acteur.secteur_icc ?? "",
          status: "Prête",
        })),
        ...csvPreview.duplicateRows.map(({ line, name, message }) => ({
          line,
          name,
          sector: "",
          status: message,
        })),
        ...csvPreview.invalidRows.map(({ line, name, message }) => ({
          line,
          name,
          sector: "",
          status: message,
        })),
      ]
        .sort((a, b) => a.line - b.line)
        .slice(0, 8)
    : [];

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 backdrop-blur-sm sm:p-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) closeIfIdle();
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-actor-title"
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        style={{ maxHeight: "94vh" }}
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-7 sm:py-5">
          <div className="flex items-start gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Building2 className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="add-actor-title"
                className="text-lg font-bold text-slate-900 sm:text-xl"
              >
                Ajouter un acteur ICC
              </h2>
            </div>
          </div>
          <button
            type="button"
            onClick={closeIfIdle}
            disabled={isSubmitting}
            aria-label="Fermer la fenêtre"
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {!createdActeur && !csvImportResult && (
          <div
            aria-label="Mode d’ajout"
            className="flex gap-2 border-b border-slate-100 px-5 py-3 sm:px-7"
          >
            <button
              type="button"
              aria-pressed={mode === "manual"}
              onClick={() => setMode("manual")}
              className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                mode === "manual"
                  ? "bg-primary/10 text-primary"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Saisie manuelle
            </button>
            <button
              type="button"
              aria-pressed={mode === "csv"}
              onClick={() => setMode("csv")}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition ${
                mode === "csv"
                  ? "bg-primary/10 text-primary"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Upload className="h-4 w-4" />
              Import CSV
            </button>
          </div>
        )}

        {createdActeur ? (
          <div className="overflow-y-auto p-6 sm:p-10">
            <div className="mx-auto flex max-w-xl flex-col items-center text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-accent">
                <CheckCircle2 className="h-8 w-8" />
              </span>
              <h3 className="mt-4 text-xl font-bold text-slate-900">
                Acteur enregistré
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                <strong className="text-slate-900">
                  {createdActeur.nom_officiel}
                </strong>{" "}
                a été ajouté au référentiel. Si une adresse est renseignée, la
                géolocalisation est traitée par le service de création.
              </p>
              <div className="mt-6 flex w-full flex-col justify-center gap-2 sm:w-auto sm:flex-row">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    setSelectedActeurForDetail(createdActeur);
                  }}
                  className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90"
                >
                  Consulter la fiche
                </button>
                <button
                  type="button"
                  onClick={handleAddAnother}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Ajouter un autre acteur
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        ) : csvImportResult ? (
          <div className="overflow-y-auto p-6 sm:p-10">
            <div className="mx-auto flex max-w-xl flex-col items-center text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-accent">
                <CheckCircle2 className="h-8 w-8" />
              </span>
              <h3 className="mt-4 text-xl font-bold text-slate-900">
                Import terminé
              </h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {csvImportResult.imported} acteur
                {csvImportResult.imported > 1
                  ? "s ont été ajoutés"
                  : " a été ajouté"}
                .
                {csvImportResult.duplicates > 0 &&
                  ` ${csvImportResult.duplicates} doublon${csvImportResult.duplicates > 1 ? "s ont été ignorés" : " a été ignoré"}.`}{" "}
                La géolocalisation des adresses sera traitée automatiquement.
              </p>
              <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
                {csvImportResult.firstActeur && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      setSelectedActeurForDetail(csvImportResult.firstActeur);
                    }}
                    className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90"
                  >
                    Consulter une fiche importée
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        ) : mode === "csv" ? (
          <div className="min-h-0 flex-1 overflow-y-auto">
            <div className="space-y-5 px-5 py-6 sm:px-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Importer plusieurs acteurs
                  </h3>
                  <p className="mt-1 max-w-2xl text-xs leading-5 text-slate-500">
                    Fichier CSV séparé par virgules, points-virgules ou
                    tabulations. Champs obligatoires : nom, secteur, type,
                    nature juridique, date, e-mail, téléphone, produit ou
                    service, taille, modèle économique, cible, périmètre et
                    adresse. Les catégories doivent utiliser les valeurs
                    prédéfinies.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleDownloadTemplate}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                >
                  <Download className="h-4 w-4" />
                  Télécharger le modèle
                </button>
              </div>

              <label
                htmlFor="actor-csv-file"
                className="flex cursor-pointer flex-col items-center rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50 px-5 py-8 text-center transition hover:border-primary/50 hover:bg-primary/3"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  {isReadingCsv ? (
                    <Loader2 className="h-5 w-5 animate-spin" />
                  ) : (
                    <FileSpreadsheet className="h-5 w-5" />
                  )}
                </span>
                <span className="mt-3 text-sm font-semibold text-slate-800">
                  {isReadingCsv
                    ? "Lecture du fichier…"
                    : csvPreview
                      ? csvPreview.fileName
                      : "Choisir un fichier CSV"}
                </span>
                <span className="mt-1 text-xs text-slate-500">
                  Utilisez le modèle pour obtenir les bons noms de colonnes.
                </span>
                <input
                  id="actor-csv-file"
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(event) => void handleCsvFile(event)}
                  disabled={isReadingCsv || isSubmitting}
                  className="sr-only"
                />
              </label>

              {csvError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{csvError}</span>
                </div>
              )}

              {csvPreview && (
                <section className="space-y-4 rounded-2xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-slate-900">
                        Aperçu du fichier
                      </h4>
                      <p className="mt-1 text-xs text-slate-500">
                        {csvPreview.totalRows} ligne
                        {csvPreview.totalRows > 1 ? "s" : ""} détectée
                        {csvPreview.totalRows > 1 ? "s" : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleResetCsv}
                      disabled={isSubmitting}
                      className="text-xs font-semibold text-primary hover:underline disabled:opacity-50"
                    >
                      Retirer le fichier
                    </button>
                  </div>

                  <div className="grid gap-2 sm:grid-cols-3">
                    <div className="rounded-xl bg-emerald-50 p-3">
                      <p className="text-xs text-emerald-800">À importer</p>
                      <p className="mt-1 text-lg font-bold text-emerald-900">
                        {csvPreview.validRows.length}
                      </p>
                    </div>
                    <div className="rounded-xl bg-amber-50 p-3">
                      <p className="text-xs text-amber-800">Doublons ignorés</p>
                      <p className="mt-1 text-lg font-bold text-amber-900">
                        {csvPreview.duplicateRows.length}
                      </p>
                    </div>
                    <div className="rounded-xl bg-rose-50 p-3">
                      <p className="text-xs text-rose-800">Lignes invalides</p>
                      <p className="mt-1 text-lg font-bold text-rose-900">
                        {csvPreview.invalidRows.length}
                      </p>
                    </div>
                  </div>

                  {csvPreview.invalidRows.length > 0 && (
                    <div
                      role="alert"
                      className="rounded-xl border border-rose-200 bg-rose-50 p-3"
                    >
                      <p className="text-sm font-semibold text-rose-900">
                        Import bloqué : aucune ligne ne sera créée tant que le
                        fichier contient des erreurs.
                      </p>
                      <ul className="mt-2 max-h-32 space-y-1 overflow-y-auto text-xs text-rose-800">
                        {csvPreview.invalidRows.slice(0, 20).map((issue) => (
                          <li key={`${issue.line}-${issue.name}`}>
                            Ligne {issue.line} — {issue.name}: {issue.message}
                          </li>
                        ))}
                        {csvPreview.invalidRows.length > 20 && (
                          <li>
                            … et {csvPreview.invalidRows.length - 20} autre
                            {csvPreview.invalidRows.length - 20 > 1
                              ? "s erreur"
                              : " erreur"}
                            {csvPreview.invalidRows.length - 20 > 1 ? "s" : ""}.
                          </li>
                        )}
                      </ul>
                    </div>
                  )}

                  {csvPreviewRows.length > 0 && (
                    <div className="overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full min-w-xl text-left text-xs">
                        <thead className="bg-slate-50 text-slate-500">
                          <tr>
                            <th className="px-3 py-2 font-semibold">Ligne</th>
                            <th className="px-3 py-2 font-semibold">Acteur</th>
                            <th className="px-3 py-2 font-semibold">Secteur</th>
                            <th className="px-3 py-2 font-semibold">Statut</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {csvPreviewRows.map((row) => (
                            <tr key={`${row.line}-${row.name}`}>
                              <td className="px-3 py-2 text-slate-500">
                                {row.line}
                              </td>
                              <td className="max-w-48 truncate px-3 py-2 font-medium text-slate-800">
                                {row.name}
                              </td>
                              <td className="px-3 py-2 text-slate-600">
                                {row.sector || "—"}
                              </td>
                              <td className="max-w-64 px-3 py-2 text-slate-600">
                                {row.status}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {csvPreview.validRows.length === 0 &&
                    csvPreview.invalidRows.length === 0 && (
                      <p className="text-sm text-slate-600">
                        Tous les noms du fichier existent déjà. Aucun acteur à
                        importer.
                      </p>
                    )}
                </section>
              )}
            </div>

            <footer className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <p className="text-xs text-slate-500">
                Les lignes en doublon sont ignorées; tout le fichier est rejeté
                si une ligne est invalide.
              </p>
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={closeIfIdle}
                  disabled={isSubmitting}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={() => void handleCsvImport()}
                  disabled={
                    isSubmitting ||
                    isReadingCsv ||
                    !csvPreview ||
                    csvPreview.invalidRows.length > 0 ||
                    csvPreview.validRows.length === 0
                  }
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  {isSubmitting
                    ? "Import en cours…"
                    : `Importer ${csvPreview?.validRows.length ?? 0} acteur${csvPreview?.validRows.length === 1 ? "" : "s"}`}
                </button>
              </div>
            </footer>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="flex min-h-0 flex-1 flex-col"
          >
            <div className="min-h-0 flex-1 space-y-7 overflow-y-auto px-5 py-6 sm:px-7">
              <section className="space-y-4">
                <div>
                  <h3 className="text-md font-bold text-accent">
                    Informations de base
                  </h3>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <TextField
                      id="actor-name"
                      label="Nom officiel"
                      value={formData.nom_officiel}
                      onChange={(value) => updateField("nom_officiel", value)}
                      placeholder="Nom de l’organisation ou de l’acteur"
                      required
                      error={formErrors.nom_officiel}
                    />
                  </div>
                  <TextField
                    id="actor-acronym"
                    label="Acronyme"
                    value={formData.accronyme}
                    onChange={(value) =>
                      updateField("accronyme", value || null)
                    }
                    placeholder="Ex. : CCT"
                  />
                  <SelectField
                    id="actor-type"
                    label="Type d’acteur"
                    value={formData.type_acteur}
                    options={getOptions(ICC_COLUMN_OPTIONS.type_acteur)}
                    onChange={(value) => updateField("type_acteur", value)}
                    required
                    error={formErrors.type_acteur}
                  />
                  <SelectField
                    id="actor-legal-status"
                    label="Nature juridique"
                    value={formData.nature_juridique}
                    options={getOptions(ICC_COLUMN_OPTIONS.nature_juridique)}
                    onChange={(value) => updateField("nature_juridique", value)}
                    required
                    error={formErrors.nature_juridique}
                  />
                  <TextField
                    id="actor-date"
                    label="Date de création"
                    type="text"
                    value={formData.date_creation}
                    onChange={(value) =>
                      updateField("date_creation", value || null)
                    }
                    placeholder="AAAA ou AAAA-MM-JJ"
                    required
                    error={formErrors.date_creation}
                  />
                  <SelectField
                    id="actor-sector"
                    label="Secteur ICC"
                    value={formData.secteur_icc}
                    options={getOptions(ICC_COLUMN_OPTIONS.secteur_icc)}
                    onChange={(value) =>
                      updateField("secteur_icc", value ?? "")
                    }
                    placeholder="Choisir un secteur"
                    required
                    error={formErrors.secteur_icc}
                  />
                </div>
              </section>

              <section className="space-y-4 border-t border-slate-100 pt-6">
                <div>
                  <h3 className="text-md font-bold text-accent">
                    Activité et modèle économique
                  </h3>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <SelectField
                    id="actor-product"
                    label="Produit ou service"
                    value={formData.produit_service}
                    options={getOptions(ICC_COLUMN_OPTIONS.produit_service)}
                    onChange={(value) => updateField("produit_service", value)}
                    required
                    error={formErrors.produit_service}
                  />
                  <SelectField
                    id="actor-size"
                    label="Taille de la structure"
                    value={formData.taille}
                    options={getOptions(ICC_COLUMN_OPTIONS.taille)}
                    onChange={(value) => updateField("taille", value)}
                    required
                    error={formErrors.taille}
                  />
                  <SelectField
                    id="actor-business-model"
                    label="Modèle économique"
                    value={formData.modele_eco}
                    options={getOptions(ICC_COLUMN_OPTIONS.modele_eco)}
                    onChange={(value) => updateField("modele_eco", value)}
                    required
                    error={formErrors.modele_eco}
                  />
                  <SelectField
                    id="actor-target"
                    label="Public cible"
                    value={formData.cible}
                    options={getOptions(ICC_COLUMN_OPTIONS.cible)}
                    onChange={(value) => updateField("cible", value)}
                    required
                    error={formErrors.cible}
                  />
                  <div className="sm:col-span-2">
                    <SelectField
                      id="actor-market"
                      label="Périmètre du marché"
                      value={formData.perimetre_marche}
                      options={getOptions(ICC_COLUMN_OPTIONS.perimetre_marche)}
                      onChange={(value) =>
                        updateField("perimetre_marche", value)
                      }
                      required
                      error={formErrors.perimetre_marche}
                    />
                  </div>
                </div>
              </section>

              <section className="space-y-4 border-t border-slate-100 pt-6">
                <div className="flex items-start gap-3">
                  <div>
                    <h3 className="text-md font-bold text-accent">Contact</h3>
                  </div>
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <TextField
                    id="actor-email"
                    label="E-mail"
                    type="email"
                    value={formData.email}
                    onChange={(value) => updateField("email", value || null)}
                    placeholder="contact@exemple.tn"
                    required
                    error={formErrors.email}
                  />
                  <TextField
                    id="actor-phone"
                    label="Téléphone"
                    value={formData.num}
                    onChange={(value) => updateField("num", value || null)}
                    placeholder="+216 ..."
                    required
                    error={formErrors.num}
                  />
                  <div className="sm:col-span-2">
                    <TextField
                      id="actor-address"
                      label="Adresse"
                      value={formData.adresse}
                      onChange={(value) =>
                        updateField("adresse", value || null)
                      }
                      placeholder="Rue, quartier, ville et code postal"
                      required
                      error={formErrors.adresse}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <TextField
                      id="actor-source"
                      label="Source ou référence"
                      value={formData.sources}
                      onChange={(value) =>
                        updateField("sources", value || null)
                      }
                      placeholder="URL ou référence de la source"
                    />
                  </div>
                </div>
              </section>

              {submitError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}
            </div>

            <footer className="flex flex-col-reverse gap-2 border-t border-slate-100 bg-slate-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
              <p className="text-xs text-slate-500">
                <span className="text-primary">*</span> Champs obligatoires
              </p>
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={closeIfIdle}
                  disabled={isSubmitting}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  {isSubmitting ? "Enregistrement…" : "Enregistrer l’acteur"}
                </button>
              </div>
            </footer>
          </form>
        )}
      </section>
    </div>,
    document.body,
  );
};
