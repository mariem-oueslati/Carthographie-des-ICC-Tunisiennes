import React, { useEffect, useState } from "react";
import { Image as ImageIcon, Plus, Upload, X } from "lucide-react";

import {
  getOpps,
  createOpp,
  deleteOpp,
  toggleOppPublished,
  uploadOppCover,
  removeOppCover,
  type Opp,
  updateOpp,
} from "../services/oppService";
import { OppGrid } from "../components/opps/oppGrid";
import { OppDetails } from "../components/opps/oppDetails";

const CATEGORIES = [
  "Toutes",
  "Appel à projets",
  "Opportunité de financement",
  "Formation / Atelier",
  "Résidence artistique",
  "Événement / Festival",
  "Emploi / Stage",
  "Concours",
  "Autre",
];

export const OppsPage: React.FC = () => {
  const [opps, setOpps] = useState<Opp[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState("Toutes");
  const [selectedOpp, setSelectedOpp] = useState<Opp | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingOpp, setEditingOpp] = useState<Opp | null>(null);
  const [savingOpp, setSavingOpp] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreviewUrl, setCoverPreviewUrl] = useState<string | null>(null);
  const [removeExistingCover, setRemoveExistingCover] = useState(false);

  const [newOpp, setNewOpp] = useState({
    titre: "",
    article: "",
    categorie: "Appel à projets",
    organisation: "",
    lieu: "",
    eligibilite: "",
    instructionsc: "",
    lienc: "",
    emailc: "",
    date_limite: "",
  });

  useEffect(
    () => () => {
      if (coverPreviewUrl) URL.revokeObjectURL(coverPreviewUrl);
    },
    [coverPreviewUrl],
  );

  const selectCoverFile = (file: File | null) => {
    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
      "image/gif",
    ];

    if (file && !allowedTypes.includes(file.type)) {
      alert("Format non pris en charge. Choisissez une image.");
      return;
    }

    setCoverFile(file);
    setCoverPreviewUrl(file ? URL.createObjectURL(file) : null);
    if (file) setRemoveExistingCover(false);
  };

  const openCreateForm = () => {
    setEditingOpp(null);
    setNewOpp({
      titre: "",
      article: "",
      categorie: "Appel à projets",
      organisation: "",
      lieu: "",
      eligibilite: "",
      instructionsc: "",
      lienc: "",
      emailc: "",
      date_limite: "",
    });
    setCoverFile(null);
    setCoverPreviewUrl(null);
    setRemoveExistingCover(false);
    setShowAddModal(true);
  };

  const openEditForm = (opp: Opp) => {
    if (opp.publie) return;

    setEditingOpp(opp);
    setNewOpp({
      titre: opp.titre,
      article: opp.article ?? "",
      categorie: opp.categorie ?? CATEGORIES[1],
      organisation: opp.organisation ?? "",
      lieu: opp.lieu ?? "",
      eligibilite: opp.eligibilite ?? "",
      instructionsc: opp.instructionsc ?? "",
      lienc: opp.lienc ?? "",
      emailc: opp.emailc ?? "",
      date_limite: opp.date_limite?.slice(0, 10) ?? "",
    });
    setCoverFile(null);
    setCoverPreviewUrl(null);
    setRemoveExistingCover(false);
    setSelectedOpp(null);
    setShowAddModal(true);
  };

  const closeOppForm = () => {
    setShowAddModal(false);
    setEditingOpp(null);
    setCoverFile(null);
    setCoverPreviewUrl(null);
    setRemoveExistingCover(false);
  };

  const loadOpps = async () => {
    try {
      const data = await getOpps();
      setOpps(data);
      setLoadError(null);
    } catch (error) {
      console.error("Erreur de chargement :", error);
      setLoadError("Impossible de charger les opportunités. Réessayez.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;

    getOpps()
      .then((data) => {
        if (!active) return;
        setOpps(data);
        setLoadError(null);
      })
      .catch((error: unknown) => {
        if (!active) return;
        console.error("Erreur de chargement :", error);
        setLoadError("Impossible de charger les opportunités. Réessayez.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    if (savingOpp || !newOpp.titre.trim() || !newOpp.article.trim()) return;

    try {
      setSavingOpp(true);
      const cover = coverFile ? await uploadOppCover(coverFile) : null;

      try {
        const values = {
          titre: newOpp.titre.trim(),
          article: newOpp.article.trim(),
          categorie: newOpp.categorie,
          organisation: newOpp.organisation.trim() || null,
          lieu: newOpp.lieu.trim() || null,
          eligibilite: newOpp.eligibilite.trim() || null,
          instructionsc: newOpp.instructionsc.trim() || null,
          lienc: newOpp.lienc.trim() || null,
          emailc: newOpp.emailc.trim() || null,
          date_limite: newOpp.date_limite || null,
        };

        if (editingOpp) {
          await updateOpp(editingOpp.id, {
            ...values,
            ...(cover ? { cover: cover.url } : {}),
            ...(removeExistingCover ? { cover: null } : {}),
          });
        } else {
          await createOpp({
            ...values,
            cover: cover?.url ?? null,
            publie: false,
          });
        }
      } catch (error) {
        if (cover) {
          try {
            await removeOppCover(cover.path);
          } catch (cleanupError) {
            console.error(
              "Impossible de supprimer l'cover téléversée :",
              cleanupError,
            );
          }
        }
        throw error;
      }

      closeOppForm();
      await loadOpps();

      setNewOpp({
        titre: "",
        article: "",
        categorie: "Appel à projets",
        organisation: "",
        lieu: "",
        eligibilite: "",
        instructionsc: "",
        lienc: "",
        emailc: "",
        date_limite: "",
      });
    } catch (error) {
      console.error("Erreur d'enregistrement :", error);
      alert(
        editingOpp
          ? "Impossible d'enregistrer les modifications."
          : "Impossible d'ajouter cette opportunité.",
      );
    } finally {
      setSavingOpp(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Supprimer définitivement cette opportunité ?")) {
      return;
    }

    try {
      await deleteOpp(id);
      setOpps((current) => current.filter((opp) => opp.id !== id));
      if (selectedOpp?.id === id) setSelectedOpp(null);
    } catch (error) {
      console.error("Erreur de suppression :", error);
      alert("La suppression a échoué.");
    }
  };

  const handleTogglePublished = async (opp: Opp) => {
    try {
      const updated = await toggleOppPublished(opp.id, !opp.publie);
      const updatedWithMedia = {
        ...updated,
        cover: opp.cover,
      };

      setOpps((current) =>
        current.map((item) => (item.id === opp.id ? updatedWithMedia : item)),
      );

      if (selectedOpp?.id === opp.id) {
        setSelectedOpp(updatedWithMedia);
      }
    } catch (error) {
      console.error("Erreur de publication :", error);
      alert("Impossible de modifier le statut.");
    }
  };

  const filteredOpps =
    selectedCategory === "Toutes"
      ? opps
      : opps.filter((opp) => opp.categorie === selectedCategory);
  const displayedCoverUrl =
    coverPreviewUrl ??
    (editingOpp?.cover && !removeExistingCover ? editingOpp.cover : null);

  if (selectedOpp) {
    return (
      <OppDetails
        opp={selectedOpp}
        onBack={() => setSelectedOpp(null)}
        onEdit={openEditForm}
      />
    );
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* EN-TÊTE */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Opportunités ICC</h1>
          <p className="text-slate-400 text-xs mt-1">
            Gestion des appels à projets, formations, financements, résidences
            et autres opportunités du secteur culturel et créatif.
          </p>
        </div>

        <button
          onClick={openCreateForm}
          className="px-4 py-2 bg-primary text-white rounded-lg text-xs font-bold flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Ajouter une opportunité
        </button>
      </div>

      {/* INDICATEURS */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {[
          { label: "Total", value: opps.length },
          { label: "Publiées", value: opps.filter((o) => o.publie).length },
          { label: "Brouillons", value: opps.filter((o) => !o.publie).length },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-slate-800/80 border border-slate-700 rounded-xl p-4"
          >
            <p className="text-xs text-slate-400">{stat.label}</p>
            <p className="text-2xl font-black text-white mt-1">{stat.value}</p>
          </div>
        ))}
      </div>

      {/* FILTRES */}
      <div className="flex flex-wrap gap-2 text-xs">
        {CATEGORIES.map((category) => (
          <button
            key={category}
            onClick={() => setSelectedCategory(category)}
            className={`px-3 py-1.5 rounded-xl border transition-colors ${
              selectedCategory === category
                ? "bg-slate-800 text-primary border-primary"
                : "bg-slate-900 text-slate-400 border-slate-800"
            }`}
          >
            {category}
          </button>
        ))}
      </div>

      {/* LISTE DES OPPORTUNITÉS */}
      {loading ? (
        <p className="text-slate-400 text-sm">Chargement...</p>
      ) : loadError ? (
        <div role="alert" className="text-sm text-rose-400">
          <p>{loadError}</p>
          <button
            type="button"
            onClick={() => void loadOpps()}
            className="mt-2 underline"
          >
            Réessayer
          </button>
        </div>
      ) : filteredOpps.length === 0 ? (
        <div className="text-center py-16 text-slate-500">
          Aucune opportunité trouvée.
        </div>
      ) : (
        <OppGrid
          opps={filteredOpps}
          onSelect={setSelectedOpp}
          onEdit={openEditForm}
          onTogglePublished={handleTogglePublished}
          onDelete={handleDelete}
        />
      )}

      {/* MODALE D'AJOUT */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-base font-bold text-white">
                {editingOpp
                  ? "Modifier le brouillon"
                  : "Ajouter une opportunité"}
              </h2>
              <button
                type="button"
                disabled={savingOpp}
                onClick={closeOppForm}
                className="text-slate-400 disabled:cursor-not-allowed disabled:opacity-50"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5 text-xs">
              <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Informations générales
                  </h3>
                  <p className="mt-1 text-slate-500">
                    Titre, catégorie et informations pratiques.
                  </p>
                </div>
                <input
                  required
                  placeholder="Titre de l'opportunité"
                  value={newOpp.titre}
                  onChange={(e) =>
                    setNewOpp({ ...newOpp, titre: e.target.value })
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white"
                />
                <div className="grid gap-3 sm:grid-cols-2">
                  <input
                    placeholder="Organisation"
                    value={newOpp.organisation}
                    onChange={(e) =>
                      setNewOpp({ ...newOpp, organisation: e.target.value })
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white"
                  />
                  <select
                    value={newOpp.categorie}
                    onChange={(e) =>
                      setNewOpp({ ...newOpp, categorie: e.target.value })
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white"
                  >
                    {CATEGORIES.slice(1).map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                  <input
                    placeholder="Lieu"
                    value={newOpp.lieu}
                    onChange={(e) =>
                      setNewOpp({ ...newOpp, lieu: e.target.value })
                    }
                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white"
                  />
                  <label className="space-y-1 text-slate-400">
                    <span className="block">Date limite</span>
                    <input
                      type="date"
                      value={newOpp.date_limite}
                      onChange={(e) =>
                        setNewOpp({ ...newOpp, date_limite: e.target.value })
                      }
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white"
                    />
                  </label>
                </div>
              </section>

              <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Contenu de l'opportunité
                  </h3>
                  <p className="mt-1 text-slate-500">
                    Présentez l'offre, ses critères et les étapes de candidature.
                  </p>
                </div>
                <textarea
                  required
                  rows={7}
                  placeholder="Article complet"
                  value={newOpp.article}
                  onChange={(e) =>
                    setNewOpp({ ...newOpp, article: e.target.value })
                  }
                  className="w-full resize-y bg-slate-900 border border-slate-700 rounded-lg p-3 text-white"
                />
                <textarea
                  rows={3}
                  placeholder="Conditions d'éligibilité (optionnel)"
                  value={newOpp.eligibilite}
                  onChange={(e) =>
                    setNewOpp({ ...newOpp, eligibilite: e.target.value })
                  }
                  className="w-full resize-y bg-slate-900 border border-slate-700 rounded-lg p-3 text-white"
                />
                <textarea
                  rows={3}
                  placeholder="Modalités de candidature (optionnel)"
                  value={newOpp.instructionsc}
                  onChange={(e) =>
                    setNewOpp({ ...newOpp, instructionsc: e.target.value })
                  }
                  className="w-full resize-y bg-slate-900 border border-slate-700 rounded-lg p-3 text-white"
                />
              </section>

              <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Image de couverture
                  </h3>
                  <p className="mt-1 text-slate-500">
                    Ajoutez une image claire pour illustrer l'offre.
                  </p>
                </div>
                <label
                  htmlFor="opp-cover-file"
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault();
                    selectCoverFile(event.dataTransfer.files[0] ?? null);
                  }}
                  className="block cursor-pointer rounded-xl border-2 border-dashed border-slate-600 bg-slate-900/80 p-4 transition-colors hover:border-primary hover:bg-slate-900"
                >
                  <input
                    id="opp-cover-file"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    onChange={(event) => {
                      selectCoverFile(event.target.files?.[0] ?? null);
                      event.currentTarget.value = "";
                    }}
                    className="sr-only"
                  />
                  {displayedCoverUrl ? (
                    <div className="overflow-hidden rounded-lg border border-slate-700 bg-black/40">
                      <img
                        src={displayedCoverUrl}
                        alt="Aperçu de la couverture"
                        className="mx-auto max-h-64 w-full object-contain"
                      />
                    </div>
                  ) : (
                    <div className="flex min-h-28 flex-col items-center justify-center gap-2 text-center">
                      <ImageIcon className="h-7 w-7 text-slate-500" />
                      <span className="font-semibold text-slate-200">
                        Déposez une image ici ou cliquez pour parcourir
                      </span>
                      <span className="text-slate-500">
                        JPG, PNG, WebP ou GIF
                      </span>
                    </div>
                  )}
                  {coverFile && (
                    <span className="mt-3 block truncate text-center text-slate-400">
                      {coverFile.name}
                    </span>
                  )}
                </label>
                {(coverFile || displayedCoverUrl) && (
                  <button
                    type="button"
                    onClick={() => {
                      setCoverFile(null);
                      setCoverPreviewUrl(null);
                      setRemoveExistingCover(Boolean(editingOpp?.cover));
                    }}
                    className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                    Retirer l'image
                  </button>
                )}
              </section>

              <section className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Candidature
                  </h3>
                  <p className="mt-1 text-slate-500">
                    Ajoutez un lien ou une adresse de contact.
                  </p>
                </div>
                <input
                  type="url"
                  placeholder="Lien de candidature"
                  value={newOpp.lienc}
                  onChange={(e) =>
                    setNewOpp({ ...newOpp, lienc: e.target.value })
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white"
                />
                <input
                  type="email"
                  placeholder="E-mail de candidature"
                  value={newOpp.emailc}
                  onChange={(e) =>
                    setNewOpp({ ...newOpp, emailc: e.target.value })
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white"
                />
              </section>

              <div className="flex justify-end gap-2 border-t border-slate-800 pt-4">
                <button
                  type="button"
                  disabled={savingOpp}
                  onClick={closeOppForm}
                  className="px-4 py-2 bg-slate-800 text-slate-300 rounded-lg disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingOpp}
                  className="inline-flex items-center gap-2 px-5 py-2 bg-primary text-white rounded-lg font-bold disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Upload className="h-4 w-4" />
                  {savingOpp
                    ? "Enregistrement..."
                    : editingOpp
                      ? "Enregistrer les modifications"
                      : "Enregistrer en brouillon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
