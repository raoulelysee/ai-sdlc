// npm run dev: check the two installs, sync Python packages, start the backend and the frontend.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function stop(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

const [major, minor] = process.versions.node.split(".").map(Number);
if (major < 20 || (major === 20 && minor < 19)) {
  stop(`Accountable needs Node.js 20.19 or later (you have ${process.versions.node}).\nInstall the current LTS from https://nodejs.org and run npm run dev again.`);
}

const uv = spawnSync("uv", ["--version"], { shell: true, encoding: "utf8" });
if (uv.status !== 0) {
  stop("Accountable needs uv to run its backend.\nInstall it from https://docs.astral.sh/uv/getting-started/installation/ and run npm run dev again.");
}

if (!existsSync(join(root, "node_modules", "concurrently"))) {
  stop("Run npm install once first, then npm run dev.");
}

console.log("Preparing the backend (uv sync)...");
const sync = spawnSync("uv", ["sync"], { cwd: root, shell: true, stdio: "inherit" });
if (sync.status !== 0) stop("uv sync failed. See the message above.");

const { default: concurrently } = await import("concurrently");
const { result } = concurrently(
  [
    {
      name: "backend",
      command: "uv run uvicorn --factory backend.app:create_app --host 127.0.0.1 --port 8000",
      prefixColor: "cyan",
    },
    { name: "frontend", command: "npm run dev -w frontend -- --open", prefixColor: "green" },
  ],
  { cwd: root, killOthersOn: ["failure", "success"], prefix: "name" },
);

console.log("\nAccountable is starting at http://127.0.0.1:5173 (Ctrl+C to stop).\n");
result.then(
  () => process.exit(0),
  () => process.exit(1),
);
