import type { MonthFigures } from "../../api/types";
import { formatMoney } from "../../lib/money";
import { shortMonthName } from "../../lib/dates";

const LONG = [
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

export interface ChartPoint {
  key: string; // "2026-11"
  label: string; // "Nov"
  initial: string; // "N"
  longLabel: string; // "Nov 2026"
  revenue: number;
  won: number;
  lost: number;
  soFar: boolean; // the current month isn't over
}

/** The API's 12 months as chart points, oldest first, this month last and marked "so far". */
export function chartPoints(months: MonthFigures[]): ChartPoint[] {
  return months.map((m, i) => {
    const [year, month] = m.month.split("-").map(Number);
    const label = shortMonthName(month - 1);
    return {
      key: m.month,
      label,
      initial: label[0],
      longLabel: `${label} ${year}`,
      revenue: m.revenue,
      won: m.won,
      lost: m.lost,
      soFar: i === months.length - 1,
    };
  });
}

export function previousMonthName(months: MonthFigures[]): string {
  const [, month] = months[months.length - 2].month.split("-").map(Number);
  return LONG[month - 1];
}

/** "$18,000 more than October", "$5,000 less than October", "Same as October". */
export function comparisonText(thisMonth: number, lastMonth: number, lastMonthName: string): string {
  const diff = Math.round((thisMonth - lastMonth) * 100) / 100;
  if (diff === 0) return `Same as ${lastMonthName}`;
  return `${formatMoney(Math.abs(diff))} ${diff > 0 ? "more" : "less"} than ${lastMonthName}`;
}

/** Deals-won tooltip: "Sep 2026 · 0 won · 1 lost · $0", with "· so far" on this month. */
export function barTooltipText(p: ChartPoint): string {
  return `${p.longLabel} · ${p.won} won · ${p.lost} lost · ${formatMoney(p.revenue)}${p.soFar ? " · so far" : ""}`;
}

/** Revenue tooltip: "Nov 2026 · $30,000 won · 1 deal". */
export function lineTooltipText(p: ChartPoint): string {
  return `${p.longLabel} · ${formatMoney(p.revenue)} won · ${p.won} ${p.won === 1 ? "deal" : "deals"}${p.soFar ? " · so far" : ""}`;
}
