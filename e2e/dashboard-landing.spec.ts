import { expect, test } from "./fixtures";

test("SC1 the app lands on a full dashboard", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await expect(page.getByText("Wednesday 18 November 2026")).toBeVisible();

  await expect(page.getByRole("img", { name: /Line chart of revenue won/ }).locator(".recharts-line-curve").first()).toBeVisible();
  await expect(page.getByRole("img", { name: /Bar chart of deals won/ }).locator(".recharts-bar-rectangle").first()).toBeVisible();
  await expect(page.getByRole("list", { name: "Share of open value by stage" }).getByRole("listitem")).toHaveCount(4);

  await expect(page.getByLabel("5 overdue")).toHaveText("5");
  await expect(page.getByLabel("8 in the next 7 days")).toHaveText("8");
  await expect(page.getByRole("list", { name: "Recent activities" }).getByRole("listitem")).toHaveCount(15);
});
