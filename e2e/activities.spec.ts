import { expect, test } from "./fixtures";
import { panel, save } from "./helpers";

test.use({ book: "mini" });

const timeline = (page: import("@playwright/test").Page) => page.getByRole("list", { name: "Timeline" }).getByRole("listitem");

test("SC5 on Dana: log a call with a follow-up, edit it, mark it done, delete it", async ({ page }) => {
  await page.goto("/contacts/1");
  await page.getByRole("button", { name: "Log activity" }).click();
  await panel(page).getByLabel("Type").selectOption("call");
  await panel(page).getByLabel("Description").fill("Call Dana about the renewal");
  await panel(page).getByLabel("Follow-up date (optional)").fill("2026-11-20");
  await save(page);

  await expect(timeline(page).first()).toContainText("Call Dana about the renewal");
  await expect(timeline(page).first()).toContainText("Follow up 20 Nov 2026");

  await timeline(page).first().getByRole("button", { name: /^Edit/ }).click();
  await panel(page).getByLabel("Description").fill("Call Dana about the two-year renewal");
  await save(page);
  await expect(timeline(page).first()).toContainText("Call Dana about the two-year renewal");

  await timeline(page).first().getByRole("button", { name: "Mark done" }).click();
  await expect(timeline(page).first().getByText("Done", { exact: true })).toBeVisible();

  await timeline(page).first().getByRole("button", { name: /^Delete/ }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Call Dana about the two-year renewal")).toHaveCount(0);
  await page.reload();
  await expect(timeline(page).first()).toBeVisible();
  await expect(page.getByText("Call Dana about the two-year renewal")).toHaveCount(0);
});

test("SC5 an email logged on Charlie shows first in Charlie's and Bluefin's timelines", async ({ page }) => {
  await page.goto("/deals/3");
  await page.getByRole("button", { name: "Log activity" }).click();
  await panel(page).getByLabel("Type").selectOption("email");
  await panel(page).getByLabel("Description").fill("Sent Charlie the contract");
  await save(page);
  await expect(timeline(page).first()).toContainText("Sent Charlie the contract");

  await page.getByRole("link", { name: "Bluefin Travel" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Bluefin Travel" })).toBeVisible();
  await expect(timeline(page).first()).toContainText("Sent Charlie the contract");
});
