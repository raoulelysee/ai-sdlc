import { chromium } from "@playwright/test";
import path from "node:path";
import { TEST_DB, USER_DB } from "./env";

export default async function globalSetup() {
  if (path.resolve(TEST_DB).toLowerCase() === path.resolve(USER_DB).toLowerCase()) {
    throw new Error("Tests must not use your data: the test database points at data/accountable.db.");
  }
  try {
    const browser = await chromium.launch({ channel: "chrome" });
    await browser.close();
  } catch {
    throw new Error(
      "The end-to-end tests need Google Chrome. Install it from https://www.google.com/chrome/ and run npm test again.",
    );
  }
}
