/**
 * Timings with the large data set (1,000 / 5,000 / 2,000 / 20,000). Run with `npm run perf`, not part of `npm test`.
 * Each figure is the median of 5 runs, measured with performance.now() in the page.
 * Results are written to perf/results.json for docs/STATUS.md.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";
import { ROOT } from "../env";
import { expect, test } from "../fixtures";

test.use({ book: "large", freezeClock: false });
test.describe.configure({ mode: "serial" });

const RUNS = 5;
const results: Record<string, { median: number; runs: number[]; target: number }> = {};
const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

function record(name: string, runs: number[], target: number) {
  results[name] = { median: Math.round(median(runs) * 10) / 10, runs: runs.map((r) => Math.round(r * 10) / 10), target };
  console.log(`${name}: median ${results[name].median} ms (target ${target} ms) runs ${results[name].runs.join(", ")}`);
}

test.afterAll(() => {
  mkdirSync(path.join(ROOT, "perf"), { recursive: true });
  writeFileSync(path.join(ROOT, "perf", "results.json"), JSON.stringify(results, null, 2));
});

/** Time from navigation start to the first element matching `selector` being on screen. */
async function loadTime(page: Page, url: string, selector: string) {
  await page.goto(url);
  await page.waitForSelector(selector, { state: "visible", timeout: 30_000 });
  return page.evaluate(() => performance.now());
}

test("page load per route", async ({ page }) => {
  const routes: Array<[string, string]> = [
    ["dashboard", "[data-testid=revenue-12m]"],
    ["organizations", "table[aria-label=Organizations] tbody td"],
    ["contacts", "table[aria-label=Contacts] tbody td"],
    ["deals", "table[aria-label=Deals] tbody td"],
    ["pipeline", "[data-testid^=card-]"],
  ];
  for (const [name, selector] of routes) {
    const runs: number[] = [];
    for (let i = 0; i < RUNS; i++) runs.push(await loadTime(page, name === "dashboard" ? "/" : `/${name}`, selector));
    record(`load /${name === "dashboard" ? "" : name}`, runs, 500);
  }
});

test("contacts search: typing 'ann' to rows updated", async ({ page }) => {
  await page.goto("/contacts");
  await page.waitForSelector("table[aria-label=Contacts] tbody td");
  const runs: number[] = [];
  for (let i = 0; i < RUNS; i++) {
    runs.push(
      await page.evaluate(async () => {
        const input = document.querySelector<HTMLInputElement>('input[placeholder="Search contacts"]')!;
        const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        setValue.call(input, "");
        input.dispatchEvent(new Event("input", { bubbles: true }));
        await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
        const start = performance.now();
        for (const text of ["a", "an", "ann"]) {
          setValue.call(input, text);
          input.dispatchEvent(new Event("input", { bubbles: true }));
        }
        await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
        const rows = [...document.querySelectorAll("table[aria-label=Contacts] tbody tr td:first-child")];
        if (!rows.every((td) => td.closest("tr")!.textContent!.toLowerCase().includes("ann"))) throw new Error("rows not filtered");
        return performance.now() - start;
      }),
    );
  }
  record("contacts search 'ann'", runs, 100);
});

test("deals sort by value: click to rows re-ordered", async ({ page }) => {
  await page.goto("/deals");
  await page.waitForSelector("table[aria-label=Deals] tbody td");
  const runs: number[] = [];
  for (let i = 0; i < RUNS; i++) {
    runs.push(
      await page.evaluate(async () => {
        const header = [...document.querySelectorAll("table[aria-label=Deals] th button")].find((b) => b.textContent!.startsWith("Value")) as HTMLButtonElement;
        const first = () => document.querySelector("table[aria-label=Deals] tbody tr:not([aria-hidden]) td:nth-child(5)")!.textContent;
        const before = first();
        const start = performance.now();
        header.click();
        await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
        const elapsed = performance.now() - start;
        // Cycle back through the remaining sort states so every run starts unsorted.
        if (first() === before) throw new Error("rows not re-ordered");
        header.click();
        header.click();
        await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
        return elapsed;
      }),
    );
  }
  record("deals sort by value", runs, 100);
});

test("board drag: drop to totals updated", async ({ page }) => {
  await page.goto("/pipeline");
  await page.waitForSelector("[data-testid^=card-]");
  const runs: number[] = [];
  for (let i = 0; i < RUNS; i++) {
    const from = i % 2 === 0 ? "new" : "qualified";
    const to = i % 2 === 0 ? "qualified" : "new";
    const card = page.locator(`[data-testid=column-${from}] [data-testid^=card-]`).first();
    const target = page.locator(`[data-testid=column-${to}] .ch`);
    await page.evaluate((stage) => {
      const el = document.querySelector(`[data-testid=value-${stage}]`)!;
      (window as any).__perf = { drop: 0, done: 0 };
      document.addEventListener("pointerup", () => ((window as any).__perf.drop = performance.now()), { capture: true, once: true });
      new MutationObserver((_m, obs) => {
        (window as any).__perf.done = performance.now();
        obs.disconnect();
      }).observe(el, { characterData: true, childList: true, subtree: true });
    }, to);
    const box = (await card.boundingBox())!;
    const dest = (await target.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width / 2 + 10, box.y + box.height / 2 + 10, { steps: 3 });
    await page.mouse.move(dest.x + dest.width / 2, dest.y + dest.height + 40, { steps: 8 });
    await page.mouse.up();
    await page.waitForFunction(() => (window as any).__perf.done > 0, null, { timeout: 10_000 });
    runs.push(await page.evaluate(() => (window as any).__perf.done - (window as any).__perf.drop));
    await page.waitForLoadState("networkidle");
  }
  record("board drag, drop to totals", runs, 100);
});

test("GET /api/dashboard, timed on the server", async ({ request }) => {
  const runs: number[] = [];
  for (let i = 0; i < RUNS; i++) {
    const res = await request.get("http://127.0.0.1:8100/api/dashboard?today=2026-11-18");
    expect(res.ok()).toBeTruthy();
    runs.push(Number(/dur=([\d.]+)/.exec(res.headers()["server-timing"] ?? "")?.[1]));
  }
  record("GET /api/dashboard (server)", runs, 200);
});
