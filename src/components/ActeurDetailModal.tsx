import React, { useState } from "react";
import { useApp } from "../context/AppContext";
import { getSecteurCouleur, splitIccValues } from "../models/iccColumnOptions";
import type { icc } from "../models/types";

import {
  X,
  MapPin,
  Mail,
  Phone,
  Save,
  AlertTriangle,
  Edit,
  Trash2,
} from "lucide-react";

interface ActeurDetailModalProps {
  acteur: icc;
  onClose: () => void;
}

type EditableField =
  | "nom_officiel"
  | "accronyme"
  | "type_acteur"
  | "nature_juridique"
  | "date_creation"
  | "taille"
  | "secteur_icc"
  | "modele_eco"
  | "cible"
  | "perimetre_marche"
  | "produit_service"
  | "email"
  | "num"
  | "adresse"
  | "sources"
  | "latitude"
  | "longitude";

interface FieldProps {
  label: string;
  value: unknown;
}

interface InputFieldProps {
  label: string;
  field: EditableField;
  value: string | number | null | undefined;
  type?: string;
  onChange: (field: EditableField, value: string | number | null) => void;
}

const formatValue = (value: unknown): string => {
  if (value === null || value === undefined || value === "") {
    return "Non renseigné";
  }

  return String(value);
};

const Field: React.FC<FieldProps> = ({ label, value }) => (
  <div className="space-y-1 min-w-0">
    <span className="block text-xs text-slate-400">{label}</span>
    <span className="block text-sm text-slate-200 wrap-break-words">
      {formatValue(value)}
    </span>
  </div>
);

const InputField: React.FC<InputFieldProps> = ({
  label,
  field,
  value,
  type = "text",
  onChange,
}) => (
  <label className="block space-y-2">
    <span className="block text-sm font-medium text-slate-300">{label}</span>

    <input
      type={type}
      step={type === "number" ? "any" : undefined}
      value={value ?? ""}
      onChange={(event) => {
        const rawValue = event.target.value;

        onChange(
          field,
          type === "number"
            ? rawValue === ""
              ? null
              : Number(rawValue)
            : rawValue,
        );
      }}
      className="w-full rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
    />
  </label>
);

export const ActeurDetailModal: React.FC<ActeurDetailModalProps> = ({
  acteur,
  onClose,
}) => {
  const { updateActeur, deleteActeur } = useApp();

  const [editForm, setEditForm] = useState<icc>({ ...acteur });
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const secteurs = splitIccValues(acteur.secteur_icc);

  const updateField = <K extends keyof icc>(field: K, value: icc[K]) => {
    setEditForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleFieldChange = (
    field: EditableField,
    value: string | number | null,
  ) => {
    setEditForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const handleStartEditing = () => {
    setEditForm({ ...acteur });
    setIsEditing(true);
    setShowDeleteConfirm(false);
    setErrorMessage("");
  };

  const handleCancelEditing = () => {
    setEditForm({ ...acteur });
    setIsEditing(false);
    setErrorMessage("");
  };

  const handleSaveEdit = async () => {
    if (!editForm.nom_officiel?.trim()) {
      setErrorMessage("Le nom officiel est obligatoire.");
      return;
    }

    const latitude = editForm.latitude;
    const longitude = editForm.longitude;
    if (
      (latitude != null && longitude == null) ||
      (latitude == null && longitude != null) ||
      (latitude != null &&
        (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
      (longitude != null &&
        (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))
    ) {
      setErrorMessage(
        "Saisissez une latitude et une longitude valides, ou laissez les deux champs vides.",
      );
      return;
    }

    setSaving(true);
    setErrorMessage("");

    try {
      await updateActeur(
        acteur.id,
        {
          nom_officiel: editForm.nom_officiel.trim(),
          accronyme: editForm.accronyme,
          type_acteur: editForm.type_acteur,
          nature_juridique: editForm.nature_juridique,
          date_creation: editForm.date_creation,
          produit_service: editForm.produit_service,
          taille: editForm.taille,
          secteur_icc: editForm.secteur_icc,
          modele_eco: editForm.modele_eco,
          cible: editForm.cible,
          perimetre_marche: editForm.perimetre_marche,
          email: editForm.email,
          num: editForm.num,
          adresse: editForm.adresse,
          sources: editForm.sources,
          latitude,
          longitude,
          geo_precision: editForm.geo_precision,
        },
        "Contributeur",
        "Mise à jour des informations de l'acteur",
      );

      setIsEditing(false);
    } catch (error) {
      console.error("Erreur lors de la mise à jour :", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Impossible d'enregistrer les modifications.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    setErrorMessage("");

    try {
      await deleteActeur(acteur.id);
      onClose();
    } catch (error) {
      console.error("Erreur de suppression :", error);

      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Impossible de supprimer cet acteur.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="p-5 border-b border-slate-800 bg-slate-950/60 flex items-start justify-between gap-4">
          {/* Official name, acronym and actions */}
          <div className="flex-1 min-w-0 flex flex-col gap-3">
            {/* Sector */}
            <div className="flex flex-wrap items-center gap-2">
              {secteurs.length > 0 ? (
                secteurs.map((secteur) => {
                  const color = getSecteurCouleur(secteur);

                  return (
                    <span
                      key={secteur}
                      className="rounded-full border px-2.5 py-1 text-xs font-semibold"
                      style={{
                        backgroundColor: `${color}20`,
                        borderColor: color,
                        color,
                      }}
                    >
                      {secteur}
                    </span>
                  );
                })
              ) : (
                <span className="rounded-full border border-slate-500 px-2.5 py-1 text-xs font-semibold text-slate-500">
                  Non renseigné
                </span>
              )}
            </div>

            {/* Name and acronym */}
            <div className="space-y-1 min-w-0">
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                {acteur.nom_officiel}
                {acteur.accronyme && <span> ({acteur.accronyme})</span>}
              </h2>
            </div>

            {/* Actions */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {isEditing ? (
                <>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleCancelEditing}
                    className="rounded-lg border border-primary px-3 py-1.5 text-xs text-primary hover:bg-primary/90 hover:text-white! disabled:opacity-50"
                  >
                    Annuler
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSaveEdit()}
                    disabled={saving}
                    className="flex items-center gap-1.5 rounded-lg bg-accent hover:bg-accent/90 px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {saving ? "Sauvegarde..." : "Sauvegarder"}
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={handleStartEditing}
                    className="flex items-center gap-1.5 rounded-lg border border-secondary bg-white px-3 py-1.5 text-xs text-secondary hover:bg-secondary hover:text-white disabled:opacity-50"
                  >
                    <Edit className="h-3.5 w-3.5" />
                    Modifier
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => setShowDeleteConfirm(true)}
                    className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs text-primary hover:bg-primary hover:text-white disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Supprimer
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Close button */}
          <button
            type="button"
            aria-label="Fermer la fiche acteur"
            disabled={saving}
            onClick={onClose}
            className="shrink-0 rounded-lg p-2 text-primary0 hover:bg-primary hover:text-white disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Delete confirmation */}
        {showDeleteConfirm && (
          <div className="p-4 bg-primary/40 border-b border-primary0/30 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-zinc-50">
              <AlertTriangle className="w-4 h-4 text-zinc-50" />
              Confirmer la suppression définitive de cet acteur ?
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleDelete()}
                className="px-3 py-1.5 bg-primary text-white rounded-lg text-xs disabled:opacity-50"
              >
                {saving ? "Suppression..." : "Confirmer"}
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => setShowDeleteConfirm(false)}
                className="px-3 py-1.5 bg-slate-800 text-slate-300 rounded-lg text-xs"
              >
                Annuler
              </button>
            </div>
          </div>
        )}

        {/* Error message */}
        {errorMessage && (
          <div
            role="alert"
            className="mx-5 mt-4 p-3 rounded-lg bg-primary/40 border border-primary0/30 text-primary text-xs"
          >
            {errorMessage}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {isEditing ? (
            <>
              <h3 className="text-sm font-bold text-white">
                Modifier la fiche acteur
              </h3>

              {/* General information */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <InputField
                  label="Nom officiel *"
                  field="nom_officiel"
                  value={editForm.nom_officiel}
                  onChange={handleFieldChange}
                />

                <InputField
                  label="Acronyme"
                  field="accronyme"
                  value={editForm.accronyme}
                  onChange={handleFieldChange}
                />

                <InputField
                  label="Type d'acteur"
                  field="type_acteur"
                  value={editForm.type_acteur}
                  onChange={handleFieldChange}
                />

                <InputField
                  label="Nature juridique"
                  field="nature_juridique"
                  value={editForm.nature_juridique}
                  onChange={handleFieldChange}
                />

                <InputField
                  label="Date de création"
                  field="date_creation"
                  value={editForm.date_creation}
                  onChange={handleFieldChange}
                />

                <InputField
                  label="Taille de l'organisation"
                  field="taille"
                  value={editForm.taille}
                  onChange={handleFieldChange}
                />

                <InputField
                  label="Secteur ICC"
                  field="secteur_icc"
                  value={editForm.secteur_icc}
                  onChange={handleFieldChange}
                />

                <InputField
                  label="Modèle économique"
                  field="modele_eco"
                  value={editForm.modele_eco}
                  onChange={handleFieldChange}
                />

                <InputField
                  label="Public cible"
                  field="cible"
                  value={editForm.cible}
                  onChange={handleFieldChange}
                />

                <InputField
                  label="Périmètre du marché"
                  field="perimetre_marche"
                  value={editForm.perimetre_marche}
                  onChange={handleFieldChange}
                />

                <InputField
                  label="Email"
                  field="email"
                  value={editForm.email}
                  onChange={handleFieldChange}
                />

                <InputField
                  label="Téléphone"
                  field="num"
                  value={editForm.num}
                  onChange={handleFieldChange}
                />
              </div>

              {/* Products and services */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-300">
                  Produits et services
                </label>

                <textarea
                  rows={3}
                  value={editForm.produit_service ?? ""}
                  onChange={(event) =>
                    updateField("produit_service", event.target.value)
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-primary"
                />
              </div>

              {/* Address */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-300">
                  Adresse
                </label>

                <textarea
                  rows={2}
                  value={editForm.adresse ?? ""}
                  onChange={(event) =>
                    updateField("adresse", event.target.value)
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-primary"
                />
              </div>

              {/* Sources */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-300">
                  Sources
                </label>

                <textarea
                  rows={3}
                  value={editForm.sources ?? ""}
                  onChange={(event) =>
                    updateField("sources", event.target.value)
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-primary"
                />
              </div>

              {/* Geolocation */}
              <div className="border-t border-slate-800 pt-4 space-y-3">
                <h4 className="text-xs font-bold text-slate-300">
                  Géolocalisation
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <InputField
                    label="Latitude"
                    field="latitude"
                    type="number"
                    value={editForm.latitude}
                    onChange={handleFieldChange}
                  />

                  <InputField
                    label="Longitude"
                    field="longitude"
                    type="number"
                    value={editForm.longitude}
                    onChange={handleFieldChange}
                  />

                  <label className="block space-y-1">
                    <span className="text-xs font-semibold text-slate-300">
                      Précision géographique
                    </span>

                    <select
                      value={editForm.geo_precision ?? "unknown"}
                      onChange={(event) =>
                        updateField("geo_precision", event.target.value)
                      }
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-xs text-white"
                    >
                      <option value="unknown">Inconnue</option>
                      <option value="exact_address">Adresse exacte</option>
                      <option value="not_found">Adresse non trouvée</option>
                    </select>
                  </label>
                </div>
              </div>
            </>
          ) : (
            <>
              {/* General information */}
              <section className="space-y-3">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Informations générales
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-800/40 p-4 rounded-xl border border-slate-700/60">
                  <Field label="Nom officiel" value={acteur.nom_officiel} />
                  <Field label="Acronyme" value={acteur.accronyme} />
                  <Field label="Type d'acteur" value={acteur.type_acteur} />
                  <Field
                    label="Nature juridique"
                    value={acteur.nature_juridique}
                  />
                  <Field
                    label="Date de création"
                    value={acteur.date_creation}
                  />
                  <Field label="Taille" value={acteur.taille} />
                  <Field label="Modèle économique" value={acteur.modele_eco} />
                  <Field label="Public cible" value={acteur.cible} />
                  <Field
                    label="Périmètre du marché"
                    value={acteur.perimetre_marche}
                  />
                </div>
              </section>

              {/* Sector and activities */}
              <section className="space-y-3">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Secteur et activités
                </h3>

                <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-700/60 space-y-3">
                  <Field label="Secteur ICC" value={acteur.secteur_icc} />
                  <Field
                    label="Produits et services"
                    value={acteur.produit_service}
                  />
                </div>
              </section>

              {/* Contact information */}
              <section className="space-y-3">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Coordonnées publiques
                </h3>

                <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-700/60 space-y-3 text-sm">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-primary" />

                    {acteur.email ? (
                      <a
                        href={`mailto:${acteur.email}`}
                        className="text-slate-200 hover:text-primary"
                      >
                        {acteur.email}
                      </a>
                    ) : (
                      <span className="text-slate-500">
                        Email non renseigné
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <Phone className="w-4 h-4 text-primary" />
                    <span className="text-slate-200">
                      {formatValue(acteur.num)}
                    </span>
                  </div>

                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-primary mt-0.5" />
                    <span className="text-slate-200">
                      {formatValue(acteur.adresse)}
                    </span>
                  </div>
                </div>
              </section>

              {/* Sources */}
              <section className="space-y-3">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Sources et traçabilité
                </h3>

                <div className="bg-slate-800/40 p-4 rounded-xl border border-slate-700/60">
                  <Field label="Sources" value={acteur.sources} />
                </div>
              </section>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between gap-3 text-xs text-slate-400">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg bg-primary px-4 py-1.5 text-white hover:bg-primary/90 disabled:opacity-50"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
