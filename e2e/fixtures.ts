import { test as base, expect, type Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { API_PORT, CONTROL_PORT, ROOT, TEST_DB, TODAY } from "./env";

export type Book = "sample" | "mini" | "empty" | "large";

export const API = `http://127.0.0.1:${API_PORT}/api`;

type Fixtures = {
  /** Which data set the test starts from. Set per file with test.use({ book: "mini" }). */
  book: Book;
  /** Freeze the browser clock at 18 Nov 2026, 10:00 (default). The perf run turns it off: it also fakes performance.now(). */
  freezeClock: boolean;
  /** Let an expected 4xx or 5xx through the error check, e.g. allow(422, "/api/deals"). */
  allow: (status: number, urlPart: string) => void;
  restartBackend: () => Promise<void>;
  runSeed: () => void;
  api: <T = any>(method: string, pathname: string, body?: unknown) => Promise<T>;
};

type Internal = { _allowed: Array<[number, string]>; _guard: void };

export const test = base.extend<Fixtures & Internal>({
  book: ["sample", { option: true }],
  freezeClock: [true, { option: true }],

  _allowed: async ({}, use) => {
    await use([]);
  },

  allow: async ({ _allowed }, use) => {
    await use((status, urlPart) => {
      _allowed.push([status, urlPart]);
    });
  },

  // Fresh data, a fixed browser clock, and the error check on every page.
  _guard: [
    async ({ page, book, freezeClock, request, _allowed }, use, testInfo) => {
      const reset = await request.post(`${API}/__test__/reset?book=${book}`);
      expect(reset.ok(), "reset the test database").toBeTruthy();
      if (freezeClock) await page.clock.setFixedTime(new Date(`${TODAY}T10:00:00`));

      const problems: string[] = [];
      page.on("console", (msg) => {
        if (msg.type() !== "error") return;
        // The browser also logs an allowed API error as "Failed to load resource"; the response check covers it.
        const failed = /Failed to load resource: the server responded with a status of (\d+)/.exec(msg.text());
        if (failed && _allowed.some(([s]) => s === Number(failed[1]))) return;
        problems.push(`console error: ${msg.text()}`);
      });
      page.on("pageerror", (err) => problems.push(`page error: ${err.message}`));
      page.on("response", (res) => {
        const url = res.url();
        const status = res.status();
        if (!url.includes("/api/") || status < 400) return;
        if (_allowed.some(([s, part]) => s === status && url.includes(part))) return;
        problems.push(`unexpected ${status} from ${res.request().method()} ${url}`);
      });

      await use();

      if (testInfo.status === testInfo.expectedStatus) {
        expect(problems, "no console errors and no unexpected API errors").toEqual([]);
      }
    },
    { auto: true },
  ],

  restartBackend: async ({}, use) => {
    await use(async () => {
      const res = await fetch(`http://127.0.0.1:${CONTROL_PORT}/restart`, { method: "POST" });
      expect(res.ok, "restart the backend").toBeTruthy();
    });
  },

  runSeed: async ({}, use) => {
    await use(() => {
      execFileSync("uv", ["run", "python", "-m", "backend.seed", "--reset", "--today", TODAY], {
        cwd: ROOT,
        env: { ...process.env, ACCOUNTABLE_DB: TEST_DB, ACCOUNTABLE_TEST: "1" },
        shell: process.platform === "win32",
        stdio: "pipe",
      });
    });
  },

  api: async ({ request }, use) => {
    await use(async (method: string, pathname: string, body?: unknown) => {
      const res = await request.fetch(`${API}${pathname}`, { method, data: body });
      return res.status() === 204 ? null : res.json();
    });
  },
});

export { expect, type Page };
