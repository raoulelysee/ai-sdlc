import type { StageKey } from "../api/types";

export interface Stage {
  key: StageKey;
  name: string;
  probability: number;
  open: boolean;
  /** Bright colour for dots and tags. */
  ui: string;
  /** Deeper step that reads on white (bars, chart segments). */
  deep: string;
}

// Concern 3: open stages use Sea Green, Marigold, Coral and Cerulean; Won dark Sea Green; Lost grey.
export const STAGES: Stage[] = [
  { key: "new", name: "New", probability: 10, open: true, ui: "#06D6A0", deep: "#05A87E" },
  { key: "qualified", name: "Qualified", probability: 25, open: true, ui: "#FFC145", deep: "#D99A1A" },
  { key: "proposal", name: "Proposal", probability: 50, open: true, ui: "#F78C6B", deep: "#E0603A" },
  { key: "negotiation", name: "Negotiation", probability: 75, open: true, ui: "#118AB2", deep: "#118AB2" },
  { key: "won", name: "Won", probability: 100, open: false, ui: "#04785A", deep: "#04785A" },
  { key: "lost", name: "Lost", probability: 0, open: false, ui: "#C5D1D5", deep: "#8AA3AB" },
];

export const STAGE_KEYS = STAGES.map((s) => s.key);
export const OPEN_STAGES = STAGES.filter((s) => s.open);
const BY_KEY = Object.fromEntries(STAGES.map((s) => [s.key, s])) as Record<StageKey, Stage>;

export function stage(key: StageKey): Stage {
  return BY_KEY[key];
}

export function isOpen(key: StageKey): boolean {
  return BY_KEY[key].open;
}

/** Value × probability / 100 in dollars, worked out in whole cents with half a cent rounded up, as the backend does. */
export function expectedRevenue(value: number, probability: number): number {
  const cents = Math.round(value * 100);
  return Math.round((cents * probability) / 100) / 100;
}
