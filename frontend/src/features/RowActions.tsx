import { Pencil, Trash2 } from "lucide-react";

export function RowActions({ name, onEdit, onDelete }: { name: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <>
      <button type="button" className="icon-btn" aria-label={`Edit ${name}`} onClick={onEdit}>
        <Pencil className="ico" aria-hidden="true" />
      </button>
      <button type="button" className="icon-btn danger" aria-label={`Delete ${name}`} onClick={onDelete}>
        <Trash2 className="ico" aria-hidden="true" />
      </button>
    </>
  );
}

export function LoadError({ what }: { what: string }) {
  return (
    <div className="panel empty" role="alert">
      Couldn't load {what}. Check that Accountable is running, then refresh.
    </div>
  );
}
