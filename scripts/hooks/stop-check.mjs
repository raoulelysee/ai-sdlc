// Claude Code Stop hook: runs `npm run check:quick` when the agent finishes a turn.
// On failure it blocks the stop once and sends the failure back to fix. When the agent is already
// continuing because of this hook (`stop_hook_active`), it lets it stop, so it can never loop.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const MAX_REASON = 6000;

const input = JSON.parse(readFileSync(0, "utf8") || "{}");
if (input.stop_hook_active) process.exit(0);

const env = { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" };
const run = spawnSync("npm run check:quick", { cwd: root, shell: true, env, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
if (run.status === 0) process.exit(0);

const output = `${run.stdout ?? ""}${run.stderr ?? ""}`.replace(/\x1b\[[0-9;]*m/g, "");
const summary = output.slice(output.lastIndexOf("=== Check summary"));
const steps = summary
  .split("\n")
  .filter((line) => /^(PASS|FAIL)\s/.test(line))
  .map((line) => ({ failed: line.startsWith("FAIL"), name: line.replace(/^\w+\s+/, "").replace(/\s+\(\d+s\)\s*$/, "") }));
const failedSteps = steps.filter((s) => s.failed).map((s) => s.name);

// A step's output runs from its "=== name ===" header to the next step's header (npm test has nested headers).
function stepOutput(name) {
  const start = output.indexOf(`=== ${name} ===`);
  if (start < 0) return "";
  const ends = [...steps.map((s) => output.indexOf(`=== ${s.name} ===`, start + 1)), output.indexOf("=== Check summary", start)];
  const end = Math.min(...ends.filter((i) => i > start));
  return output.slice(start, Number.isFinite(end) ? end : undefined).trim();
}

const budget = Math.floor(MAX_REASON / Math.max(failedSteps.length, 1));
const details = (failedSteps.length ? failedSteps.map(stepOutput) : [output])
  // Test runners print their failures and counts last, so keep the end of a long output.
  .map((text) => (text.length > budget ? `...\n${text.slice(-budget)}` : text))
  .join("\n\n");

console.log(
  JSON.stringify({
    decision: "block",
    reason:
      `npm run check:quick failed. Fix these before finishing (don't weaken rules or silence findings):\n` +
      `${failedSteps.map((s) => `- ${s}`).join("\n") || "(no summary found)"}\n\n${details}`,
  }),
);
