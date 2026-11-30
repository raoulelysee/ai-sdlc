import { useState } from "react";
import { useDeleteImpact, useDeleteRecord, type RecordKind } from "../../api/hooks";
import type { ContactImpact, DealImpact, OrganizationImpact } from "../../api/types";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { plural } from "../../components/ui/bits";
import { useToast } from "../../components/ui/Toast";

/** What will happen to linked records (R3), in plain words with counts. */
export function deleteMessage(kind: RecordKind, name: string, impact: unknown): string {
  if (kind === "organizations") {
    const i = impact as OrganizationImpact;
    return (
      `Delete ${name}? Its ${plural(i.contacts, "contact")} and ${plural(i.deals, "deal")} will be kept with no organization. ` +
      `Its ${plural(i.activities, "activity", "activities")} will be deleted.`
    );
  }
  if (kind === "contacts") {
    const i = impact as ContactImpact;
    let text =
      `Delete ${name}? Their ${plural(i.deals, "deal")} will be kept with no main contact. ` +
      `Their ${plural(i.activities, "activity", "activities")} will be deleted.`;
    if (i.kept_activities)
      text += ` ${plural(i.kept_activities, "activity", "activities")} also linked to a deal will stay with the deal.`;
    return text;
  }
  const i = impact as DealImpact;
  let text = `Delete ${name}? Its ${plural(i.activities, "activity", "activities")} will be deleted.`;
  if (i.kept_activities)
    text += ` ${plural(i.kept_activities, "activity", "activities")} also linked to a contact will stay with the contact.`;
  return text;
}

const TITLES: Record<RecordKind, string> = {
  organizations: "Delete organization",
  contacts: "Delete contact",
  deals: "Delete deal",
};

export function DeleteDialog({
  kind,
  record,
  onClose,
  onDeleted,
}: {
  kind: RecordKind;
  record: { id: number; name: string };
  onClose: () => void;
  onDeleted?: () => void;
}) {
  const impact = useDeleteImpact(kind, record.id);
  const remove = useDeleteRecord(kind);
  const toast = useToast();
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setError(null);
    try {
      await remove.mutateAsync(record.id);
      toast(`${record.name} deleted`);
      onClose();
      onDeleted?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't delete. Try again.");
    }
  }

  return (
    <ConfirmDialog
      open
      title={TITLES[kind]}
      busy={!impact.data || remove.isPending}
      error={error ?? (impact.isError ? "Couldn't load what this delete affects. Try again." : null)}
      onConfirm={confirm}
      onCancel={onClose}
    >
      <p>
        {impact.data ? deleteMessage(kind, record.name, impact.data) : `Checking what ${record.name} is linked to…`}
      </p>
    </ConfirmDialog>
  );
}
