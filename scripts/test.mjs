// npm test: Vitest, then pytest, then Playwright. Exits non-zero if any of them fails.
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const extra = process.argv.slice(2).join(" ");

const suites = [
  { name: "Vitest (frontend unit tests)", command: "npm test -w frontend" },
  { name: "pytest (backend unit tests)", command: "uv run pytest" },
  { name: "Playwright (end-to-end tests)", command: `npx playwright test --project=e2e ${extra}`.trim() },
];

const results = [];
for (const suite of suites) {
  console.log(`\n=== ${suite.name} ===\n`);
  const started = Date.now();
  const run = spawnSync(suite.command, { cwd: root, shell: true, stdio: "inherit" });
  results.push({ ...suite, ok: run.status === 0, seconds: Math.round((Date.now() - started) / 1000) });
}

console.log("\n=== Summary ===");
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}  (${r.seconds}s)`);
process.exit(results.every((r) => r.ok) ? 0 : 1);
