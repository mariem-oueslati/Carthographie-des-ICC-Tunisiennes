import type { Opp } from "../../services/oppService";
import { OppCard } from "./oppCard";

interface OppGridProps {
  opps: Opp[];
  onSelect: (opp: Opp) => void;
  onEdit: (opp: Opp) => void;
  onTogglePublished: (opp: Opp) => void;
  onDelete: (id: string) => void;
}

export const OppGrid = ({
  opps,
  onSelect,
  onEdit,
  onTogglePublished,
  onDelete,
}: OppGridProps) => (
  <div className="grid grid-cols-1 justify-items-start gap-5 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
    {opps.map((opp) => (
      <OppCard
        key={opp.id}
        opp={opp}
        onSelect={onSelect}
        onEdit={onEdit}
        onTogglePublished={onTogglePublished}
        onDelete={onDelete}
      />
    ))}
  </div>
);