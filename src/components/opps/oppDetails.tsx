import {
  ArrowLeft,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  ImageOff,
  Mail,
  MapPin,
  type LucideIcon,
} from "lucide-react";
import type { Opp } from "../../services/oppService";

interface OppDetailsProps {
  opp: Opp;
  onBack: () => void;
  onEdit: (opp: Opp) => void;
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

const InfoBlock = ({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon;
  title: string;
  children: string;
}) => (
  <section className="rounded-xl border border-slate-800 bg-slate-950/50 p-5 sm:p-6">
    <h2 className="mb-3 flex items-center gap-2.5 text-base font-bold text-white">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/15 text-primary">
        <Icon className="h-4 w-4" />
      </span>
      {title}
    </h2>
    <p className="whitespace-pre-line text-sm leading-7 text-slate-300">
      {children}
    </p>
  </section>
);

export const OppDetails = ({ opp, onBack, onEdit }: OppDetailsProps) => {
  const facts: { icon: LucideIcon; label: string; value: string }[] = [
    opp.date_limite
      ? { icon: CalendarDays, label: "Date limite", value: opp.date_limite }
      : null,
    opp.organisation
      ? { icon: Building2, label: "Organisme", value: opp.organisation }
      : null,
    opp.lieu ? { icon: MapPin, label: "Lieu", value: opp.lieu } : null,
  ].filter((fact): fact is NonNullable<typeof fact> => fact !== null);

  const hasApplication = Boolean(opp.lienc || opp.emailc);

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 py-6 sm:px-6 lg:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className={`inline-flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm font-medium text-secondary transition-colors hover:bg-secondary hover:text-white! ${focusRing}`}
        >
          <ArrowLeft className="h-4 w-4" />
          Retour aux opportunités
        </button>
        {!opp.publie && (
          <button
            type="button"
            onClick={() => onEdit(opp)}
            className={`rounded-lg border border-slate-700 px-3 py-2 text-sm font-semibold text-slate-200 transition-colors hover:border-primary hover:text-white ${focusRing}`}
          >
            Modifier le brouillon
          </button>
        )}
      </div>

      <article className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900 shadow-xl shadow-black/20">
        {/* Cover */}
        {opp.cover ? (
          <figure className="relative isolate overflow-hidden border-b border-slate-800 bg-slate-950">
            <img
              src={opp.cover}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 -z-10 h-full w-full scale-110 object-cover opacity-30 blur-2xl"
            />
            <div className="flex justify-center p-4 sm:p-8">
              <img
                src={opp.cover}
                alt={`Image de couverture : ${opp.titre}`}
                className="max-h-128 w-auto max-w-full rounded-xl object-contain shadow-2xl shadow-black/50"
              />
            </div>
          </figure>
        ) : (
          <div className="flex h-40 flex-col items-center justify-center gap-2 border-b border-slate-800 bg-slate-950 text-slate-600">
            <ImageOff className="h-6 w-6" />
            <span className="text-sm">Aucune image de couverture</span>
          </div>
        )}

        <div className="space-y-8 p-5 sm:p-8">
          {/* Title */}
          <header className="max-w-4xl space-y-4">
            <span className="inline-flex rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              {opp.categorie || "Opportunité"}
            </span>
            <h1 className="text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl">
              {opp.titre}
            </h1>
          </header>

          <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-10">
            {/* Application panel: shown first on mobile, sticky on desktop */}
            <aside className="order-first h-fit rounded-xl border border-slate-800 bg-slate-950/60 p-5 lg:sticky lg:top-6 lg:order-last">
              <h2 className="mb-4 text-sm font-bold text-white">Candidature</h2>

              {facts.length > 0 && (
                <dl className="space-y-4">
                  {facts.map(({ icon: Icon, label, value }) => (
                    <div key={label} className="flex items-start gap-3">
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" />
                      <div className="min-w-0">
                        <dt className="text-xs text-slate-500">{label}</dt>
                        <dd className="mt-0.5 wrap-break-word text-sm font-medium text-white">
                          {value}
                        </dd>
                      </div>
                    </div>
                  ))}
                </dl>
              )}

              {hasApplication && (
                <div
                  className={`space-y-2 ${facts.length > 0 ? "mt-5 border-t border-slate-800 pt-5" : ""}`}
                >
                  {opp.lienc && (
                    <a
                      href={opp.lienc}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-bold text-white! transition hover:brightness-110 ${focusRing}`}
                    >
                      Postuler
                      <ExternalLink className="h-4 w-4" />
                    </a>
                  )}
                  {opp.emailc && (
                    <a
                      href={`mailto:${opp.emailc}`}
                      className={`inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-800 ${focusRing}`}
                    >
                      <Mail className="h-4 w-4 shrink-0" />
                      <span className="min-w-0 break-all">{opp.emailc}</span>
                    </a>
                  )}
                </div>
              )}

              {!hasApplication && (
                <p
                  className={`text-sm text-slate-500 ${facts.length > 0 ? "mt-5 border-t border-slate-800 pt-5" : ""}`}
                >
                  Les informations de candidature ne sont pas disponibles.
                </p>
              )}
            </aside>

            {/* Content */}
            <div className="min-w-0 max-w-3xl space-y-6">
              {opp.article && (
                <section aria-label="Présentation de l'opportunité">
                  <div className="whitespace-pre-line text-base leading-8 text-slate-300">
                    {opp.article}
                  </div>
                </section>
              )}

              {opp.eligibilite && (
                <InfoBlock icon={CheckCircle2} title="Conditions d'éligibilité">
                  {opp.eligibilite}
                </InfoBlock>
              )}

              {opp.instructionsc && (
                <InfoBlock
                  icon={ClipboardList}
                  title="Modalités de candidature"
                >
                  {opp.instructionsc}
                </InfoBlock>
              )}

              {!opp.article && !opp.eligibilite && !opp.instructionsc && (
                <p className="text-sm text-slate-500">
                  Aucune description n'a été renseignée pour cette opportunité.
                </p>
              )}
            </div>
          </div>
        </div>
      </article>
    </div>
  );
};
