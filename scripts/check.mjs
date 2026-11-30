// npm run check: formatting, lint, complexity, types, secrets, then npm test with coverage.
// `npm run check:quick` runs the same checks without the end-to-end tests.
// Every step runs even if one fails; the command exits non-zero if any step fails.
import { spawn, spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const quick = process.argv.includes("--quick");

const GITLEAKS_HELP =
  "gitleaks is not installed. Install it (https://github.com/gitleaks/gitleaks#installing), e.g. " +
  "`winget install Gitleaks.Gitleaks`, `brew install gitleaks`, and make sure `gitleaks` is on your PATH.";

const steps = [
  { name: "Prettier (frontend)", command: "npx prettier --check frontend" },
  { name: "ESLint (frontend, complexity 15)", command: "npm run lint -w frontend" },
  { name: "tsc (frontend)", command: "npm run typecheck -w frontend" },
  { name: "ruff format (backend)", command: "uv run ruff format --check backend" },
  { name: "ruff check (backend, C901 15)", command: "uv run ruff check backend" },
  { name: "ty (backend)", command: "uv run ty check backend" },
  { name: "gitleaks (working tree)", command: "gitleaks dir . --no-banner --redact", needs: "gitleaks" },
  { name: "gitleaks (git history)", command: "gitleaks git . --no-banner --redact", needs: "gitleaks" },
  { name: quick ? "npm test (unit tests, coverage 80%)" : "npm test (coverage 80%)", command: `node scripts/test.mjs${quick ? " --no-e2e" : ""}` },
];

function installed(tool) {
  return spawnSync(tool, ["version"], { shell: true, stdio: "ignore" }).status === 0;
}

function run(command) {
  return new Promise((resolve) => {
    const child = spawn(command, { cwd: root, shell: true, stdio: "inherit" });
    child.on("close", (status) => resolve(status === 0));
  });
}

const results = [];
for (const step of steps) {
  console.log(`\n=== ${step.name} ===\n`);
  const started = Date.now();
  let ok;
  if (step.needs && !installed(step.needs)) {
    console.error(GITLEAKS_HELP);
    ok = false;
  } else {
    ok = await run(step.command);
  }
  results.push({ name: step.name, ok, seconds: Math.round((Date.now() - started) / 1000) });
}

console.log(`\n=== Check summary${quick ? " (quick, no end-to-end tests)" : ""} ===`);
const width = Math.max(...results.map((r) => r.name.length));
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name.padEnd(width)}  (${r.seconds}s)`);
process.exit(results.every((r) => r.ok) ? 0 : 1);
