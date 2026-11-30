import { Check, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { useDeleteRecord, useSaveActivity } from "../../api/hooks";
import type { Activity } from "../../api/types";
import { ConfirmDialog } from "../../components/ui/ConfirmDialog";
import { useToast } from "../../components/ui/Toast";
import { formatDate, formatDateTime, localToday } from "../../lib/dates";
import { dueText } from "../../lib/followUps";
import { orderTimeline } from "../../lib/timeline";
import { useForms } from "../forms/FormHost";
import { ACTIVITY_ICON, ACTIVITY_LABEL } from "./icons";

/** One timeline of activities, newest first (R6.1-R6.4). Stage changes can't be edited or deleted. */
export function Timeline({ activities, label = "Timeline" }: { activities: Activity[]; label?: string }) {
  const ordered = orderTimeline(activities);
  const forms = useForms();
  const save = useSaveActivity();
  const remove = useDeleteRecord("activities");
  const toast = useToast();
  const [deleting, setDeleting] = useState<Activity | null>(null);
  const today = localToday();

  async function markDone(a: Activity) {
    try {
      await save.mutateAsync({ id: a.id, values: { done: true } });
      toast("Follow-up marked done");
    } catch {
      toast("Couldn't mark it done. Try again.", { error: true });
    }
  }

  async function confirmDelete() {
    if (!deleting) return;
    try {
      await remove.mutateAsync(deleting.id);
      toast(`${ACTIVITY_LABEL[deleting.type]} deleted`);
    } catch {
      toast("Couldn't delete it. Try again.", { error: true });
    }
    setDeleting(null);
  }

  if (ordered.length === 0) return <p className="empty">Nothing logged yet</p>;

  return (
    <>
      <ol className="timeline" aria-label={label}>
        {ordered.map((a) => {
          const Icon = ACTIVITY_ICON[a.type];
          const openFollowUp = a.follow_up_date && !a.done;
          const overdue = openFollowUp && a.follow_up_date! < today;
          return (
            <li key={a.id} className="tl-item" aria-label={`${ACTIVITY_LABEL[a.type]}: ${a.description}`}>
              <span className={`tl-icon tl-${a.type}`} aria-hidden="true">
                <Icon className="ico" />
              </span>
              <div className="tl-body">
                <div className="tl-head">
                  <span className="tl-type">{ACTIVITY_LABEL[a.type]}</span>
                  <span className="muted mono">{formatDateTime(a.occurred_at)}</span>
                </div>
                <div className="tl-text">{a.description}</div>
                <div className="tl-links muted">
                  {a.contact_id && (
                    <Link className="link" to={`/contacts/${a.contact_id}`}>
                      {a.contact_name}
                    </Link>
                  )}
                  {a.contact_id && a.deal_id && " · "}
                  {a.deal_id && (
                    <Link className="link" to={`/deals/${a.deal_id}`}>
                      {a.deal_name}
                    </Link>
                  )}
                </div>
                {a.follow_up_date && (
                  <div className={`tl-follow${overdue ? " overdue" : ""}`}>
                    {a.done ? (
                      <span className="tag tag-done">Done</span>
                    ) : (
                      <span>
                        Follow up <span className="mono">{formatDate(a.follow_up_date)}</span> ·{" "}
                        {dueText(a.follow_up_date, today)}
                      </span>
                    )}
                  </div>
                )}
              </div>
              {a.type !== "stage_change" && (
                <div className="tl-actions">
                  {openFollowUp && (
                    <button type="button" className="btn btn-quiet btn-sm" onClick={() => markDone(a)}>
                      <Check className="ico" aria-hidden="true" />
                      Mark done
                    </button>
                  )}
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Edit ${a.description}`}
                    onClick={() => forms.openActivity(a)}
                  >
                    <Pencil className="ico" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="icon-btn danger"
                    aria-label={`Delete ${a.description}`}
                    onClick={() => setDeleting(a)}
                  >
                    <Trash2 className="ico" aria-hidden="true" />
                  </button>
                </div>
              )}
            </li>
          );
        })}
      </ol>
      {deleting && (
        <ConfirmDialog
          open
          title="Delete activity"
          busy={remove.isPending}
          onConfirm={confirmDelete}
          onCancel={() => setDeleting(null)}
        >
          <p>
            Delete this {ACTIVITY_LABEL[deleting.type].toLowerCase()}, "{deleting.description}"? This can't be undone.
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}
