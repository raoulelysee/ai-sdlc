import { defineConfig } from "@playwright/test";
import { API_PORT, CONTROL_PORT, TEST_DB, TODAY, WEB_PORT } from "./e2e/env";

export default defineConfig({
  testDir: "e2e",
  globalSetup: "./e2e/global-setup.ts",
  // One backend and one database are shared, so specs run one at a time. No retries hide flaky tests.
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  // On CI, also write the HTML report, which the workflow uploads when the run fails.
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : [["list"]],
  use: {
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
    channel: "chrome",
    viewport: { width: 1440, height: 900 },
    trace: "retain-on-failure",
  },
  projects: [
    { name: "e2e", testIgnore: /perf[\\/]/ },
    { name: "perf", testMatch: /perf[\\/].*\.spec\.ts/, timeout: 300_000 },
  ],
  webServer: [
    {
      command: "node e2e/backend-supervisor.mjs",
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: {
        ACCOUNTABLE_DB: TEST_DB,
        ACCOUNTABLE_TEST: "1",
        ACCOUNTABLE_TODAY: TODAY,
        ACCOUNTABLE_API_PORT: String(API_PORT),
        ACCOUNTABLE_CONTROL_PORT: String(CONTROL_PORT),
      },
    },
    {
      command: "npm run dev -w frontend",
      url: `http://127.0.0.1:${WEB_PORT}`,
      reuseExistingServer: false,
      timeout: 60_000,
      env: { ACCOUNTABLE_WEB_PORT: String(WEB_PORT), ACCOUNTABLE_API_PORT: String(API_PORT) },
    },
  ],
});
