// Runs the test backend and lets the end-to-end fixture stop and restart it (POST /restart on the control port).
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const db = process.env.ACCOUNTABLE_DB;
const apiPort = process.env.ACCOUNTABLE_API_PORT;
const controlPort = Number(process.env.ACCOUNTABLE_CONTROL_PORT);
const userDb = path.join(root, "data", "accountable.db");

if (!db || path.resolve(db).toLowerCase() === path.resolve(userDb).toLowerCase()) {
  console.error("Tests must not use your data: set ACCOUNTABLE_DB to a test database.");
  process.exit(1);
}

// Start from a fresh test database every run.
mkdirSync(path.dirname(db), { recursive: true });
for (const suffix of ["", "-wal", "-shm"]) rmSync(db + suffix, { force: true });

const python = process.platform === "win32"
  ? path.join(root, ".venv", "Scripts", "python.exe")
  : path.join(root, ".venv", "bin", "python");
if (!existsSync(python)) {
  console.error("The Python environment is missing. Run uv sync first.");
  process.exit(1);
}

let child = null;

function start() {
  child = spawn(python, ["-m", "uvicorn", "--factory", "backend.app:create_app", "--host", "127.0.0.1", "--port", apiPort, "--log-level", "warning"], {
    cwd: root,
    env: process.env,
    stdio: "inherit",
  });
}

function stop() {
  return new Promise((resolve) => {
    if (!child || child.exitCode !== null) return resolve();
    child.once("exit", () => resolve());
    child.kill();
  });
}

async function waitHealthy() {
  for (let i = 0; i < 200; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${apiPort}/api/health`);
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("The test backend did not come back up.");
}

start();

http
  .createServer(async (req, res) => {
    if (req.method === "POST" && req.url === "/restart") {
      try {
        await stop();
        start();
        await waitHealthy();
        res.writeHead(200).end("restarted");
      } catch (err) {
        res.writeHead(500).end(String(err));
      }
      return;
    }
    res.writeHead(404).end();
  })
  .listen(controlPort, "127.0.0.1");

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    await stop();
    process.exit(0);
  });
}
process.on("exit", () => child?.kill());
