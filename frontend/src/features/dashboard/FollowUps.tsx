import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { api } from "../../api/client";
import { dashboardKey } from "../../api/hooks";
import type { Activity, Dashboard } from "../../api/types";
import { useToast } from "../../components/ui/Toast";
import { formatShortDate } from "../../lib/dates";
import { dueText } from "../../lib/followUps";

const SHOWN = 4;

/** "Mark done" removes the row at once; a failed save brings it back (spec, Follow-ups). */
function useMarkDone(today: string) {
  const client = useQueryClient();
  const toast = useToast();
  const key = dashboardKey(today);
  return useMutation({
    mutationFn: (id: number) => api<Activity>("PATCH", `/activities/${id}`, { done: true }),
    onMutate: async (id) => {
      await client.cancelQueries({ queryKey: key });
      const snapshot = client.getQueryData<Dashboard>(key);
      if (snapshot) {
        const drop = (list: Activity[]) => list.filter((a) => a.id !== id);
        client.setQueryData<Dashboard>(key, {
          ...snapshot,
          follow_ups: { overdue: drop(snapshot.follow_ups.overdue), upcoming: drop(snapshot.follow_ups.upcoming) },
        });
      }
      return { snapshot };
    },
    onError: (_err, _id, context) => {
      if (context?.snapshot) client.setQueryData(key, context.snapshot);
      toast("Couldn't mark it done. Try again.", { error: true });
    },
    onSuccess: () => {
      toast("Follow-up marked done");
      void client.invalidateQueries({ predicate: (q) => q.queryKey[0] !== "dashboard" });
    },
  });
}

function Row({ a, today, overdue, onDone }: { a: Activity; today: string; overdue: boolean; onDone: () => void }) {
  return (
    <li className="fi">
      <div className="t">{a.description}</div>
      <div className={`d${overdue ? " od" : ""}`}>
        <span className="mono">{formatShortDate(a.follow_up_date!)}</span>
        <small>{dueText(a.follow_up_date!, today)}</small>
      </div>
      <div className="w">
        {a.contact_id ? (
          <Link className="link" to={`/contacts/${a.contact_id}`}>
            {a.contact_name}
          </Link>
        ) : null}
        {a.contact_id && a.deal_id ? " · " : null}
        {a.deal_id ? (
          <Link className="link" to={`/deals/${a.deal_id}`}>
            {a.deal_name}
          </Link>
        ) : null}
      </div>
      <button
        type="button"
        className="done"
        aria-label={`Mark done: ${a.description}`}
        title="Mark done"
        onClick={onDone}
      >
        <Check className="ico" aria-hidden="true" />
      </button>
    </li>
  );
}

/** R8.5: overdue first (Raspberry), then the next 7 days, each with Mark done and a link. */
export function FollowUps({ groups, today }: { groups: Dashboard["follow_ups"]; today: string }) {
  const [all, setAll] = useState(false);
  const markDone = useMarkDone(today);
  const total = groups.overdue.length + groups.upcoming.length;
  const more = groups.overdue.length > SHOWN || groups.upcoming.length > SHOWN;
  const cut = (list: Activity[]) => (all ? list : list.slice(0, SHOWN));

  return (
    <section className="panel p fu" aria-label="Follow-ups">
      <div className="ph">
        <h2>Follow-ups</h2>
        {more && (
          <button type="button" className="link-button" onClick={() => setAll(!all)}>
            {all ? "Show fewer" : `Show all ${total}`}
          </button>
        )}
      </div>
      <div className="cols">
        <div>
          <h3 id="fu-overdue">
            <span className="cnt alert" aria-label={`${groups.overdue.length} overdue`}>
              {groups.overdue.length}
            </span>
            Overdue
          </h3>
          {groups.overdue.length === 0 ? (
            <p className="fu-empty">Nothing overdue</p>
          ) : (
            <ul aria-labelledby="fu-overdue">
              {cut(groups.overdue).map((a) => (
                <Row key={a.id} a={a} today={today} overdue onDone={() => markDone.mutate(a.id)} />
              ))}
            </ul>
          )}
        </div>
        <div>
          <h3 id="fu-upcoming">
            <span className="cnt info" aria-label={`${groups.upcoming.length} in the next 7 days`}>
              {groups.upcoming.length}
            </span>
            Next 7 days
          </h3>
          {groups.upcoming.length === 0 ? (
            <p className="fu-empty">Nothing due in the next 7 days</p>
          ) : (
            <ul aria-labelledby="fu-upcoming">
              {cut(groups.upcoming).map((a) => (
                <Row key={a.id} a={a} today={today} overdue={false} onDone={() => markDone.mutate(a.id)} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
