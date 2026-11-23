import type { Activity } from "../api/types";
import * as mini from "../test/miniBook";
import { orderTimeline } from "./timeline";

const ids = (list: Activity[]) => list.map((a) => a.id);

test("newest first", () => {
  // Acme's timeline: F1 (10 Nov), F4 (16 Nov), F5 (30 Oct), S1 (5 Nov)
  const acme = [1, 4, 5, 7].map((id) => mini.activities.find((a) => a.id === id)!);
  expect(ids(orderTimeline(acme))).toEqual([4, 1, 7, 5]);
});

test("ties are broken by id, newest id first", () => {
  const a = { ...mini.activities[0], id: 20, occurred_at: "2026-11-18T09:00" };
  const b = { ...mini.activities[1], id: 21, occurred_at: "2026-11-18T09:00" };
  expect(ids(orderTimeline([a, b]))).toEqual([21, 20]);
});

test("an activity linked to a contact and a deal of the same organization shows once", () => {
  const f3 = mini.activities.find((a) => a.id === 3)!; // Priya and Charlie, both Bluefin
  const viaContact = [f3];
  const viaDeal = [mini.activities[1], f3];
  expect(ids(orderTimeline([...viaContact, ...viaDeal]))).toEqual([3, 2]);
});
