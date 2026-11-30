import type { Activity } from "../api/types";

/** Newest first, ties broken by id (newest id first), each activity once (R6.1). */
export function orderTimeline(activities: Activity[]): Activity[] {
  const seen = new Map<number, Activity>();
  for (const a of activities) seen.set(a.id, a);
  return [...seen.values()].sort((a, b) =>
    a.occurred_at === b.occurred_at ? b.id - a.id : a.occurred_at < b.occurred_at ? 1 : -1,
  );
}
