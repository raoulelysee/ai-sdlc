import { Link } from "react-router";
import type { Activity } from "../../api/types";
import { formatDateTime, relativeDay } from "../../lib/dates";
import { STAGES } from "../../lib/stages";
import { ACTIVITY_ICON, ACTIVITY_LABEL } from "../activities/icons";

/** The colour of the stage a "Moved from X to Y" entry ends in. */
function newStageColour(a: Activity): string | undefined {
  if (a.type !== "stage_change") return undefined;
  const to = a.description.split(" to ").pop();
  return STAGES.find((s) => s.name === to)?.deep;
}

/** R8.6: the last 15 activities, newest first, stage changes included. */
export function RecentActivity({ activities, today }: { activities: Activity[]; today: string }) {
  return (
    <section className="panel p" aria-label="Recent activity">
      <div className="ph">
        <h2>Recent activity</h2>
        <span className="sub">Last 15</span>
      </div>
      {activities.length === 0 ? (
        <p className="fu-empty">Nothing logged yet</p>
      ) : (
        <ul className="acts" aria-label="Recent activities">
          {activities.map((a) => {
            const Icon = ACTIVITY_ICON[a.type as keyof typeof ACTIVITY_ICON];
            return (
              <li className="ac" key={a.id}>
                <div className="h">
                  <span style={{ color: newStageColour(a) }}>
                    <Icon className="ico" aria-hidden="true" />
                  </span>
                  <span title={formatDateTime(a.occurred_at)}>
                    {ACTIVITY_LABEL[a.type]} · {relativeDay(a.occurred_at, today)}
                  </span>
                </div>
                <div className="x">{a.description}</div>
                <div className="l">
                  {a.deal_id ? (
                    <Link className="link" to={`/deals/${a.deal_id}`}>
                      {a.deal_name}
                    </Link>
                  ) : a.contact_id ? (
                    <Link className="link" to={`/contacts/${a.contact_id}`}>
                      {a.contact_name}
                    </Link>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
