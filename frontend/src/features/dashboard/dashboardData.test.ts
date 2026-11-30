import { barTooltipText, chartPoints, comparisonText, previousMonthName } from "./dashboardData";

const months = [
  "2025-12",
  "2026-01",
  "2026-02",
  "2026-03",
  "2026-04",
  "2026-05",
  "2026-06",
  "2026-07",
  "2026-08",
  "2026-09",
  "2026-10",
  "2026-11",
].map((month) => ({ month, revenue: 0, won: 0, lost: 0 }));
months[0] = { ...months[0], revenue: 7000, won: 1 };
months[9] = { ...months[9], lost: 1 };
months[10] = { ...months[10], revenue: 12000, won: 1 };
months[11] = { ...months[11], revenue: 30000, won: 1 };

describe(`dashboard data in ${process.env.TZ}`, () => {
  test("12 chart points, Nov last and marked so far", () => {
    const points = chartPoints(months);
    expect(points).toHaveLength(12);
    expect(points.map((p) => p.label)).toEqual([
      "Dec",
      "Jan",
      "Feb",
      "Mar",
      "Apr",
      "May",
      "Jun",
      "Jul",
      "Aug",
      "Sep",
      "Oct",
      "Nov",
    ]);
    expect(points[11]).toMatchObject({ label: "Nov", longLabel: "Nov 2026", revenue: 30000, soFar: true });
    expect(points.filter((p) => p.soFar)).toHaveLength(1);
    expect(barTooltipText(points[9])).toBe("Sep 2026 · 0 won · 1 lost · $0");
    expect(barTooltipText(points[11])).toBe("Nov 2026 · 1 won · 0 lost · $30,000 · so far");
  });

  test("comparison text", () => {
    const last = previousMonthName(months);
    expect(last).toBe("October");
    expect(comparisonText(30000, 12000, last)).toBe("$18,000 more than October");
    expect(comparisonText(7000, 12000, last)).toBe("$5,000 less than October");
    expect(comparisonText(12000, 12000, last)).toBe("Same as October");
  });
});
