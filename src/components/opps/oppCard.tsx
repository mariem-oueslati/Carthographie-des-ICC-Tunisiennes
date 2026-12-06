import {
  Calendar,
  Eye,
  Image as ImageIcon,
  Pencil,
  Trash2,
} from "lucide-react";
import type { Opp } from "../../services/oppService";

interface OppCardProps {
  opp: Opp;
  onSelect: (opp: Opp) => void;
  onEdit: (opp: Opp) => void;
  onTogglePublished: (opp: Opp) => void;
  onDelete: (id: string) => void;
}

export const OppCard = ({
  opp,
  onSelect,
  onEdit,
  onTogglePublished,
  onDelete,
}: OppCardProps) => {
  const preview = opp.article?.replace(/\s+/g, " ").trim();

  return (
    <article className="w-full max-w-sm overflow-hidden rounded-2xl border border-slate-700 bg-slate-800/80 transition-colors hover:border-slate-500">
      <div className="relative h-40 bg-slate-950 p-2">
        <div className="h-full overflow-hidden rounded-xl border border-slate-600 bg-slate-900">
          {opp.cover ? (
            <img
              src={opp.cover}
              alt={opp.titre}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <ImageIcon className="w-10 h-10 text-slate-600" />
            </div>
          )}
        </div>
        <span
          className={`absolute top-3 right-3 px-2 py-1 rounded text-[10px] font-bold ${
            opp.publie
              ? "bg-emerald-500/20 text-emerald-400"
              : "bg-amber-500/20 text-amber-400"
          }`}
        >
          {opp.publie ? "Publiée" : "Brouillon"}
        </span>
      </div>

      <div className="p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] uppercase font-bold text-primary">
            {opp.categorie || "Opportunité"}
          </span>
          {opp.date_limite && (
            <span className="text-[10px] text-slate-400 flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              {opp.date_limite}
            </span>
          )}
        </div>

        <h3 className="text-base font-bold text-white">{opp.titre}</h3>
        <p className="text-xs text-slate-400 line-clamp-3 min-h-12">
          {preview || "Aucun article disponible."}
        </p>

        <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-700">
          <button
            type="button"
            onClick={() => onSelect(opp)}
            className="flex-1 px-3 py-2 bg-slate-900 text-primary rounded-lg text-xs font-semibold flex items-center justify-center gap-1"
          >
            <Eye className="w-3.5 h-3.5" />
            Voir détails
          </button>
          {!opp.publie && (
            <button
              type="button"
              onClick={() => onEdit(opp)}
              className="inline-flex items-center gap-1 rounded-lg bg-slate-900 px-3 py-2 text-xs text-slate-300 hover:text-white"
              aria-label={`Modifier ${opp.titre}`}
              title="Modifier le brouillon"
            >
              <Pencil className="h-3.5 w-3.5" />
              Modifier
            </button>
          )}
          <button
            type="button"
            onClick={() => onTogglePublished(opp)}
            className="px-3 py-2 bg-slate-900 text-slate-300 rounded-lg text-xs"
          >
            {opp.publie ? "Dépublier" : "Publier"}
          </button>
          <button
            type="button"
            onClick={() => onDelete(opp.id)}
            className="px-2 py-2 text-slate-500 hover:text-rose-400"
            title="Supprimer"
            aria-label={`Supprimer ${opp.titre}`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </article>
  );
};
