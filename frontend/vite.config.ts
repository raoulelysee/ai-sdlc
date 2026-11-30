/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const apiPort = process.env.ACCOUNTABLE_API_PORT ?? "8000";
const port = Number(process.env.ACCOUNTABLE_WEB_PORT ?? 5173);

// Tests that depend on the local date run in two time zones (docs/plan.md, "Time zones").
const DATE_TESTS = [
  "src/lib/dates.test.ts",
  "src/lib/followUps.test.ts",
  "src/lib/pipeline.test.ts",
  "src/features/dashboard/dashboardData.test.ts",
  "src/features/dashboard/DashboardPage.test.tsx",
];

export default defineConfig({
  plugins: [react()],
  server: {
    host: "127.0.0.1",
    port,
    strictPort: true,
    proxy: { "/api": { target: `http://127.0.0.1:${apiPort}`, changeOrigin: false } },
  },
  test: {
    environment: "jsdom",
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    css: false,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/test/**"],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
    projects: [
      {
        extends: true,
        test: { name: "toronto", include: ["src/**/*.test.{ts,tsx}"], env: { TZ: "America/Toronto" } },
      },
      {
        extends: true,
        test: { name: "auckland", include: DATE_TESTS, env: { TZ: "Pacific/Auckland" } },
      },
    ],
  },
});
