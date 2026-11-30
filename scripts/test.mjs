// npm test: Vitest, then pytest, then Playwright. Exits non-zero if any of them fails.
// `npm test -- --perf` also runs the performance suite (large data, slower).
// `npm test -- --no-e2e` runs only the unit tests (used by npm run check:quick).
// Unit tests fail below 80% coverage (lines, statements, functions and branches for Vitest; lines for pytest).
// Other arguments go to Playwright, e.g. `npm test -- --grep "pipeline"`.
import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const withPerf = args.includes("--perf");
const withE2e = !args.includes("--no-e2e");
const extra = args.filter((a) => a !== "--perf" && a !== "--no-e2e").join(" ");

const plain = (text) => text.replace(/\x1b\[[0-9;]*m/g, "");

// Each parser reads the runner's own final count line and returns "126 passed" style text, or null.
function vitestCounts(out) {
  const line = plain(out).match(/^\s*Tests\s+(.+?)\s*$/m);
  return line ? line[1].replace(/\s*\(\d+\)$/, "").replace(/\s*\|\s*/g, ", ") : null;
}
function pytestCounts(out) {
  const lines = plain(out).match(/^=+ (.*(?:passed|failed|error|no tests ran).*) =+$/gm);
  return lines ? lines.at(-1).replace(/^=+ | =+$/g, "").replace(/ in [\d.]+s$/, "") : null;
}
function playwrightCounts(out) {
  const text = plain(out);
  const parts = [];
  for (const kind of ["passed", "failed", "flaky", "skipped", "did not run"]) {
    const m = text.match(new RegExp(`^\\s+(\\d+) ${kind}\\b`, "m"));
    if (m) parts.push(`${m[1]} ${kind}`);
  }
  return parts.length ? parts.join(", ") : null;
}

const suites = [
  { name: "Frontend unit tests (Vitest)", command: "npm test -w frontend -- --coverage", counts: vitestCounts },
  { name: "Backend unit tests (pytest)", command: "uv run pytest --cov --cov-report=term --cov-fail-under=80", counts: pytestCounts },
];
if (withE2e) {
  suites.push({ name: "End-to-end tests (Playwright)", command: `npx playwright test --project=e2e ${extra}`.trim(), counts: playwrightCounts });
}
if (withPerf) {
  suites.push({ name: "Performance tests (Playwright, large data)", command: "npx playwright test --project=perf", counts: playwrightCounts });
}

// Runs a command, shows its output live and keeps a copy to read the counts from.
function run(command) {
  return new Promise((resolve) => {
    const env = { ...process.env, FORCE_COLOR: "1" };
    delete env.NO_COLOR;
    const child = spawn(command, { cwd: root, shell: true, env });
    let out = "";
    child.stdout.on("data", (d) => { out += d; process.stdout.write(d); });
    child.stderr.on("data", (d) => { out += d; process.stderr.write(d); });
    child.on("close", (status) => resolve({ status, out }));
  });
}

const results = [];
for (const suite of suites) {
  console.log(`\n=== ${suite.name} ===\n`);
  const started = Date.now();
  const { status, out } = await run(suite.command);
  results.push({
    name: suite.name,
    ok: status === 0,
    counts: suite.counts(out) ?? "no count found, see the output above",
    seconds: Math.round((Date.now() - started) / 1000),
  });
}

console.log("\n=== Summary ===");
const width = Math.max(...results.map((r) => r.name.length));
for (const r of results) console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name.padEnd(width)}  ${r.counts}  (${r.seconds}s)`);
if (!withPerf) console.log("\nPerformance tests not run. Use npm test -- --perf to include them.");
process.exit(results.every((r) => r.ok) ? 0 : 1);
