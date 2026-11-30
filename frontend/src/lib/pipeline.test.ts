import type { Deal } from "../api/types";
import * as mini from "../test/miniBook";
import { localToday } from "./dates";
import { applyMove, columnTotals, columns, neighbours, openTotals, positionBetween, visibleDeals } from "./pipeline";

const names = (list: Deal[]) => list.map((d) => d.name).sort();

describe(`pipeline in ${process.env.TZ}`, () => {
  test("column totals", () => {
    const t = columnTotals(mini.deals);
    expect(t.new).toEqual({ count: 1, value: 10000, expected: 1000 });
    expect(t.qualified).toEqual({ count: 1, value: 20000, expected: 5000 });
    expect(t.proposal).toEqual({ count: 1, value: 40000, expected: 20000 });
    expect(t.negotiation).toEqual({ count: 1, value: 8000, expected: 6000 });
    expect(t.won).toMatchObject({ count: 4, value: 54000 });
    expect(t.lost).toMatchObject({ count: 1, value: 25000 });
  });

  test("open totals leave Won and Lost out", () => {
    expect(openTotals(mini.deals)).toEqual({ count: 4, value: 78000, expected: 32000 });
  });

  test("quick filters on 18 Nov, 30 Nov and 1 Dec", () => {
    const today = localToday();
    expect(names(visibleDeals(mini.deals, "late", "", today))).toEqual(["Bravo"]);
    expect(names(visibleDeals(mini.deals, "month", "", today))).toEqual(["Bravo", "Charlie", "Echo"]);
    expect(names(visibleDeals(mini.deals, "late", "", "2026-11-30"))).toEqual(["Bravo"]);
    expect(names(visibleDeals(mini.deals, "month", "", "2026-11-30"))).toEqual(["Bravo", "Charlie", "Echo"]);
    expect(names(visibleDeals(mini.deals, "month", "", "2026-12-01"))).toEqual(["Alpha"]);
  });

  test("filters combine with search, and totals never change", () => {
    const before = { ...openTotals(mini.deals) };
    expect(names(visibleDeals(mini.deals, "month", "char", localToday()))).toEqual(["Charlie"]);
    expect(names(visibleDeals(mini.deals, "all", "BLUEFIN", localToday()))).toEqual(["Charlie", "Delta", "Foxtrot"]);
    expect(openTotals(mini.deals)).toEqual(before);
  });

  test("positions: the same cases as test_positions.py", () => {
    expect(positionBetween(1, 2)).toBe(1.5);
    expect(positionBetween(null, 1)).toBe(0);
    expect(positionBetween(3, null)).toBe(4);
    expect(positionBetween(null, null)).toBe(1);
    const col = [10, 11, 12];
    expect(neighbours([10, 99, 11, 12], 99)).toEqual({ before_id: 10, after_id: 11 });
    expect(neighbours([99, ...col], 99)).toEqual({ before_id: null, after_id: 10 });
    expect(neighbours([...col, 99], 99)).toEqual({ before_id: 12, after_id: null });
    expect(neighbours([99], 99)).toEqual({ before_id: null, after_id: null });
  });

  test("a move applies the stage rules to the card", () => {
    const moved = applyMove(mini.deals, { id: 1, stage: "won", before_id: 5, after_id: 6 }, localToday());
    const alpha = moved.find((d) => d.id === 1)!;
    expect(alpha).toMatchObject({
      stage: "won",
      probability: 100,
      close_date: "2026-11-18",
      position: 1.5,
      expected: 10000,
      late: false,
    });
    expect(columns(moved).won).toEqual([5, 1, 6, 8, 9]);

    const reopened = applyMove(mini.deals, { id: 5, stage: "negotiation", before_id: 4, after_id: null }, localToday());
    expect(reopened.find((d) => d.id === 5)).toMatchObject({ close_date: "2026-11-05", probability: 75, late: true });
  });

  test("a drop with no visible neighbours goes to the top of the column, as the server does", () => {
    // A filter (e.g. Late) can hide every Won card; Echo, Foxtrot, India and Hotel sit at 1 to 4.
    const moved = applyMove(mini.deals, { id: 1, stage: "won", before_id: null, after_id: null }, localToday());
    expect(moved.find((d) => d.id === 1)!.position).toBe(0);
    expect(columns(moved).won).toEqual([1, 5, 6, 8, 9]);
  });

  test("a move within a column keeps a typed probability", () => {
    const typed = mini.deals.map((d) => (d.id === 3 ? { ...d, probability: 60, expected: 24000 } : d));
    const moved = applyMove(typed, { id: 3, stage: "proposal", before_id: null, after_id: null }, localToday());
    expect(moved.find((d) => d.id === 3)).toMatchObject({ probability: 60, expected: 24000 });
  });
});
