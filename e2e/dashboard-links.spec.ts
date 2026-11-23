import { expect, test } from "./fixtures";

test("R7.8 R8.4 the late link opens the board filtered; a stage opens it unfiltered", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "6 deals past their close date" }).click();
  await expect(page).toHaveURL(/\/pipeline\?filter=late$/);
  await expect(page.getByRole("button", { name: /^Late/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-testid^=card-]")).toHaveCount(6);

  await page.goBack();
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await page.getByRole("button", { name: "Proposal, open the board" }).click();
  await expect(page).toHaveURL(/\/pipeline$/);
  await expect(page.getByRole("button", { name: "All deals" })).toHaveAttribute("aria-pressed", "true");
  expect(await page.locator("[data-testid^=card-]").count()).toBeGreaterThan(6);
});
