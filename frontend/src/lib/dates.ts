import type { StageKey } from "../api/types";
import { isOpen } from "./stages";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const LONG_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const pad = (n: number) => String(n).padStart(2, "0");

/** A local Date as a plain "YYYY-MM-DD" string. */
export function toIsoDate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Today in the computer's own time zone (Concern 8). */
export function localToday(): string {
  return toIsoDate(new Date());
}

/** "Now" for a datetime-local input: "YYYY-MM-DDTHH:MM", local time. */
export function localNow(): string {
  const d = new Date();
  return `${toIsoDate(d)}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Parse "YYYY-MM-DD" as a local date (never through UTC). */
export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.slice(0, 10).split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(iso: string, days: number): string {
  const d = parseIsoDate(iso);
  d.setDate(d.getDate() + days);
  return toIsoDate(d);
}

/** Whole days from `from` to `to` (both plain dates). */
export function daysBetween(from: string, to: string): number {
  return Math.round((parseIsoDate(to).getTime() - parseIsoDate(from).getTime()) / 86_400_000);
}

/** 18 Nov 2026 */
export function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = parseIsoDate(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** 18 Nov */
export function formatShortDate(iso: string): string {
  const d = parseIsoDate(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** Wednesday 18 November 2026 */
export function formatLongDate(iso: string): string {
  const d = parseIsoDate(iso);
  return `${DAYS[d.getDay()]} ${d.getDate()} ${LONG_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function monthName(iso: string): string {
  return LONG_MONTHS[parseIsoDate(iso).getMonth()];
}

export function shortMonthName(monthIndex: number): string {
  return MONTHS[monthIndex];
}

/** 18 Nov 2026, 14:30 */
export function formatDateTime(isoDateTime: string): string {
  return `${formatDate(isoDateTime.slice(0, 10))}, ${isoDateTime.slice(11, 16)}`;
}

/** R2.4: open stage and close date before today. */
export function isLate(stage: StageKey, closeDate: string | null, today: string): boolean {
  return isOpen(stage) && closeDate !== null && closeDate < today;
}

/** "today", "yesterday", "3 days ago", or a date for anything older than a week. */
export function relativeDay(isoDateTime: string, today: string): string {
  const days = daysBetween(isoDateTime.slice(0, 10), today);
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 7) return `${days} days ago`;
  return formatDate(isoDateTime.slice(0, 10));
}
