// Claude Code PreToolUse hook: blocks any change to a `.env` file.
// File tools are checked by path. Shell commands can't be parsed reliably for writes, so any shell
// command that names a `.env` file is blocked (reading it is denied in settings already).
import { readFileSync } from "node:fs";

// Fail closed: if anything goes wrong here, block rather than let a write to .env through.
// (Claude Code treats any exit code other than 2 as "allow".)
process.on("uncaughtException", (error) => {
  console.error(`Blocked: the .env guard failed (${error.message}), so the action is refused. Fix scripts/hooks/protect-env.mjs.`);
  process.exit(2);
});

const input = JSON.parse(readFileSync(0, "utf8"));
const tool = input.tool_name ?? "";
const args = input.tool_input ?? {};

const isEnvPath = (path) => typeof path === "string" && /(^|[\\/])\.env$/.test(path.trim());
// `.env` as a file name in a command: not part of `.env.example`, `foo.env` or `.envrc`.
const NAMES_ENV = /(^|[\s"'`=<>|;&(\\/])\.env(?![\w.-])/;

function blockedReason() {
  if (["Edit", "Write", "MultiEdit"].includes(tool) && isEnvPath(args.file_path)) return `${tool} on ${args.file_path}`;
  if (tool === "NotebookEdit" && isEnvPath(args.notebook_path)) return `${tool} on ${args.notebook_path}`;
  if (["Bash", "PowerShell"].includes(tool) && NAMES_ENV.test(args.command ?? "")) return `a ${tool} command naming .env`;
  return null;
}

const reason = blockedReason();
if (reason) {
  console.error(`Blocked: ${reason}. The .env file holds the real secrets and agents must not change it; ask the owner.`);
  process.exit(2);
}
