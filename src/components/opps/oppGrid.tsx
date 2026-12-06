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
  <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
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