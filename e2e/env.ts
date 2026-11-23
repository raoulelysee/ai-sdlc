// Ports and paths for the end-to-end run. Never the user's database or the dev ports.
import os from "node:os";
import path from "node:path";

export const ROOT = path.resolve(__dirname, "..");
export const API_PORT = 8100;
export const CONTROL_PORT = 8101;
export const WEB_PORT = 5180;
export const TODAY = "2026-11-18";
export const TEST_DB = path.join(os.tmpdir(), "accountable-e2e", "test.db");
export const USER_DB = path.join(ROOT, "data", "accountable.db");
