import { formatDate, isLate, localToday, relativeDay } from "./dates";

// Runs in America/Toronto and Pacific/Auckland (vite.config.ts).
describe(`dates in ${process.env.TZ}`, () => {
  test("formats a plain date without shifting it", () => {
    expect(formatDate("2026-11-18")).toBe("18 Nov 2026");
    expect(formatDate("2026-12-01")).toBe("1 Dec 2026");
    expect(formatDate(null)).toBe("—");
  });

  test("today is the local date, even at 23:30 when UTC is already tomorrow", () => {
    expect(localToday()).toBe("2026-11-18");
    vi.setSystemTime(new Date(2026, 10, 18, 23, 30));
    expect(localToday()).toBe("2026-11-18");
    vi.setSystemTime(new Date(2026, 10, 18, 0, 5));
    expect(localToday()).toBe("2026-11-18");
  });

  test("late rule, as in test_late_rule", () => {
    const today = localToday();
    expect(isLate("qualified", "2026-11-10", today)).toBe(true); // Bravo
    expect(isLate("proposal", "2026-11-30", today)).toBe(false); // Charlie
    expect(isLate("won", "2026-11-05", today)).toBe(false); // Echo
    expect(isLate("new", "2026-11-18", "2026-11-18")).toBe(false);
    expect(isLate("new", "2026-11-18", "2026-11-19")).toBe(true);
    expect(isLate("new", null, today)).toBe(false);
  });

  test("relative days", () => {
    expect(relativeDay("2026-11-18T09:00", "2026-11-18")).toBe("today");
    expect(relativeDay("2026-11-17T09:00", "2026-11-18")).toBe("yesterday");
    expect(relativeDay("2026-11-14T09:00", "2026-11-18")).toBe("4 days ago");
    expect(relativeDay("2026-10-30T15:00", "2026-11-18")).toBe("30 Oct 2026");
  });
});
