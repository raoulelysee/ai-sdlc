// Runs gitleaks with the given arguments, e.g. `node scripts/gitleaks.mjs git --staged`.
// Finds gitleaks on the PATH, or where `winget install Gitleaks.Gitleaks` puts it (winget doesn't always add it to the PATH).
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";

const HELP =
  "gitleaks is not installed. Install it (https://github.com/gitleaks/gitleaks#installing), e.g. " +
  "`winget install Gitleaks.Gitleaks` or `brew install gitleaks`.";

function onPath() {
  return spawnSync("gitleaks", ["version"], { stdio: "ignore" }).status === 0 ? "gitleaks" : null;
}

function fromWinget() {
  const packages = process.env.LOCALAPPDATA && join(process.env.LOCALAPPDATA, "Microsoft", "WinGet", "Packages");
  if (!packages || !existsSync(packages)) return null;
  const folder = readdirSync(packages).find((name) => name.startsWith("Gitleaks.Gitleaks_"));
  const exe = folder && join(packages, folder, "gitleaks.exe");
  return exe && existsSync(exe) ? exe : null;
}

const gitleaks = onPath() ?? fromWinget();
if (!gitleaks) {
  console.error(HELP);
  process.exit(1);
}
const { status } = spawnSync(gitleaks, process.argv.slice(2), { stdio: "inherit" });
process.exit(status ?? 1);
