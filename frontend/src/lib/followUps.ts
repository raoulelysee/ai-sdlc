import type { Activity } from "../api/types";
import { addDays, daysBetween } from "./dates";

export interface FollowUpGroups {
  overdue: Activity[];
  upcoming: Activity[];
}

/** R2.6: open follow-ups, overdue (before today) or upcoming (today to today + 7). Dates are local plain dates. */
export function followUpGroups(activities: Activity[], today: string): FollowUpGroups {
  const last = addDays(today, 7);
  const open = activities.filter((a) => a.follow_up_date && !a.done);
  const byDate = (a: Activity, b: Activity) =>
    a.follow_up_date! < b.follow_up_date! ? -1 : a.follow_up_date! > b.follow_up_date! ? 1 : a.id - b.id;
  return {
    overdue: open.filter((a) => a.follow_up_date! < today).sort(byDate),
    upcoming: open.filter((a) => a.follow_up_date! >= today && a.follow_up_date! <= last).sort(byDate),
  };
}

/** "3 days late", "today", "tomorrow", "in 4 days". */
export function dueText(followUpDate: string, today: string): string {
  const days = daysBetween(today, followUpDate);
  if (days < 0) return `${-days} ${days === -1 ? "day" : "days"} late`;
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  return `in ${days} days`;
}
