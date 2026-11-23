import { localToday } from "./dates";
import { dueText, followUpGroups } from "./followUps";
import * as mini from "../test/miniBook";

const ids = (list: { id: number }[]) => list.map((a) => a.id);

// Runs in America/Toronto and Pacific/Auckland (vite.config.ts).
describe(`follow-ups in ${process.env.TZ}`, () => {
  test("groups on 18 Nov: overdue F1; upcoming F2, F3; F4 and F5 in neither", () => {
    const { overdue, upcoming } = followUpGroups(mini.activities, localToday());
    expect(ids(overdue)).toEqual([1]);
    expect(ids(upcoming)).toEqual([2, 3]);
  });

  test("at 23:30 local on the 18th, F2 is still due today", () => {
    vi.setSystemTime(new Date(2026, 10, 18, 23, 30));
    const today = localToday();
    expect(today).toBe("2026-11-18");
    expect(ids(followUpGroups(mini.activities, today).upcoming)).toEqual([2, 3]);
    expect(dueText("2026-11-18", today)).toBe("today");
  });

  test("on 30 Nov F4 is overdue too; on 25 Nov F4 is upcoming", () => {
    expect(ids(followUpGroups(mini.activities, "2026-11-30").overdue)).toEqual([1, 2, 3, 4]);
    expect(ids(followUpGroups(mini.activities, "2026-11-25").upcoming)).toEqual([3, 4]);
  });

  test("due text", () => {
    expect(dueText("2026-11-17", "2026-11-18")).toBe("1 day late");
    expect(dueText("2026-11-03", "2026-11-18")).toBe("15 days late");
    expect(dueText("2026-11-19", "2026-11-18")).toBe("tomorrow");
    expect(dueText("2026-11-25", "2026-11-18")).toBe("in 7 days");
  });
});
