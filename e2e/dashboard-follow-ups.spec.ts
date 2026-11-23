import { expect, test, type Page } from "./fixtures";
import { panel, save } from "./helpers";

test.use({ book: "mini" });

async function logFollowUp(page: Page, text: string, date: string) {
  await page.getByRole("button", { name: "Log activity" }).click();
  await panel(page).getByLabel("Description").fill(text);
  await panel(page).getByLabel("Follow-up date (optional)").fill(date);
  await save(page);
}

test("SC5 SC6 new follow-ups appear on the dashboard; Mark done takes one away for good", async ({ page }) => {
  await page.goto("/contacts/2"); // Tom Becker
  await logFollowUp(page, "Ask Tom for the security questionnaire", "2026-11-19");
  await logFollowUp(page, "Send Tom the pricing sheet", "2026-11-17");

  await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Dashboard" }).click();
  const overdue = page.getByRole("list", { name: /Overdue/ });
  const upcoming = page.getByRole("list", { name: /Next 7 days/ });
  await expect(upcoming).toContainText("Ask Tom for the security questionnaire");
  await expect(page.getByLabel("3 in the next 7 days")).toBeVisible();
  await expect(overdue).toContainText("Send Tom the pricing sheet");
  await expect(page.getByLabel("2 overdue")).toBeVisible();

  await page.getByRole("button", { name: "Mark done: Call Dana about seat count" }).click();
  await expect(overdue).not.toContainText("Call Dana about seat count");
  await expect(page.getByLabel("1 overdue")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("1 overdue")).toBeVisible();
  await expect(page.getByRole("list", { name: /Overdue/ })).not.toContainText("Call Dana about seat count");
});
