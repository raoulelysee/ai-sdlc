/** Board logic, kept apart from the UI so it can be tested without a browser (docs/plan.md, Risks). */
import type { Deal, StageKey } from "../api/types";
import { isLate } from "./dates";
import { STAGES, expectedRevenue, isOpen, stage as stageOf } from "./stages";

export type QuickFilter = "all" | "late" | "month";

export interface Totals {
  count: number;
  value: number;
  expected: number;
}

const zero = (): Totals => ({ count: 0, value: 0, expected: 0 });
const cents = (n: number) => Math.round(n * 100) / 100;

function add(t: Totals, d: Deal) {
  t.count += 1;
  t.value = cents(t.value + d.value);
  t.expected = cents(t.expected + d.expected);
}

/** Count, value and expected revenue per column, over all deals (R7.1). */
export function columnTotals(deals: Deal[]): Record<StageKey, Totals> {
  const out = Object.fromEntries(STAGES.map((s) => [s.key, zero()])) as Record<StageKey, Totals>;
  for (const d of deals) add(out[d.stage], d);
  return out;
}

/** Board totals count open stages only (R2.5). */
export function openTotals(deals: Deal[]): Totals {
  const t = zero();
  for (const d of deals) if (isOpen(d.stage)) add(t, d);
  return t;
}

export function closesInMonth(closeDate: string | null, today: string): boolean {
  return closeDate !== null && closeDate.slice(0, 7) === today.slice(0, 7);
}

/** R7.7: Late is open deals past their close date; Closing this month is any column, this calendar month. */
export function passesFilter(d: Deal, filter: QuickFilter, today: string): boolean {
  if (filter === "late") return isLate(d.stage, d.close_date, today);
  if (filter === "month") return closesInMonth(d.close_date, today);
  return true;
}

export function matchesSearch(d: Deal, search: string): boolean {
  const q = search.trim().toLowerCase();
  if (!q) return true;
  return `${d.name} ${d.organization_name ?? ""} ${d.contact_name ?? ""}`.toLowerCase().includes(q);
}

export function visibleDeals(deals: Deal[], filter: QuickFilter, search: string, today: string): Deal[] {
  return deals.filter((d) => passesFilter(d, filter, today) && matchesSearch(d, search));
}

export function lateCount(deals: Deal[], today: string): number {
  return deals.filter((d) => isLate(d.stage, d.close_date, today)).length;
}

const byPosition = (a: Deal, b: Deal) => a.position - b.position || a.id - b.id;

/** Card ids per column, in board order. */
export function columns(deals: Deal[]): Record<StageKey, number[]> {
  const out = Object.fromEntries(STAGES.map((s) => [s.key, [] as Deal[]])) as Record<StageKey, Deal[]>;
  for (const d of deals) out[d.stage].push(d);
  return Object.fromEntries(STAGES.map((s) => [s.key, out[s.key].sort(byPosition).map((d) => d.id)])) as Record<
    StageKey,
    number[]
  >;
}

/** The midpoint rule, the same as backend/services/deals.py. */
export function positionBetween(before: number | null, after: number | null): number {
  if (before === null && after === null) return 1;
  if (before === null) return after! - 1;
  if (after === null) return before + 1;
  return (before + after) / 2;
}

/** The cards just above and just below `id` once it sits at `index` in `columnIds`. */
export function neighbours(columnIds: number[], id: number): { before_id: number | null; after_id: number | null } {
  const i = columnIds.indexOf(id);
  return {
    before_id: i > 0 ? columnIds[i - 1] : null,
    after_id: i >= 0 && i < columnIds.length - 1 ? columnIds[i + 1] : null,
  };
}

export interface Move {
  id: number;
  stage: StageKey;
  before_id: number | null;
  after_id: number | null;
}

/** What the server will do with a move (R2.2, R2.3, R7.2), applied to the cached list at once (R7.3). */
export function applyMove(deals: Deal[], move: Move, today: string): Deal[] {
  const pos = (id: number | null) => (id === null ? null : (deals.find((d) => d.id === id)?.position ?? null));
  let position: number;
  if (move.before_id === null && move.after_id === null) {
    // No visible neighbours (a filter hides the column's cards): the top of the column, as the server does.
    const others = deals.filter((d) => d.stage === move.stage && d.id !== move.id).map((d) => d.position);
    position = others.length ? Math.min(...others) - 1 : 1;
  } else {
    position = positionBetween(pos(move.before_id), pos(move.after_id));
  }
  return deals.map((d) => {
    if (d.id !== move.id) return d;
    const changed = d.stage !== move.stage;
    const probability = changed ? stageOf(move.stage).probability : d.probability;
    const close_date = changed && (move.stage === "won" || move.stage === "lost") ? today : d.close_date;
    return {
      ...d,
      stage: move.stage,
      position,
      probability,
      close_date,
      expected: expectedRevenue(d.value, probability),
      late: isLate(move.stage, close_date, today),
    };
  });
}
