import { card, column, drag } from "./board";
import { expect, test } from "./fixtures";

test.use({ book: "mini" });

test("SC6 the figures match the mini book", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("revenue-12m")).toHaveText("$49,000");
  await expect(page.getByText("3 deals won")).toBeVisible();
  await expect(page.getByTestId("this-month")).toHaveText("$30,000");
  await expect(page.getByText("$18,000 more than October")).toBeVisible();
  await expect(page.getByTestId("win-rate")).toHaveText("75%");
  await expect(page.getByTestId("open-total")).toHaveText("$78,000");
  await expect(page.getByTestId("open-expected-total")).toHaveText("$32,000");
  await expect(page.getByRole("link", { name: "1 deal past its close date" })).toBeVisible();
});

test("SC6 after Charlie is won on the board, the dashboard shows it", async ({ page }) => {
  await page.goto("/pipeline");
  await drag(page, card(page, 3), column(page, "won").locator(".cards"), 0.1);
  await expect(page.getByText("Charlie moved to Won · probability now 100%")).toBeVisible();

  await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Dashboard" }).click();
  await expect(page.getByTestId("revenue-12m")).toHaveText("$89,000");
  await expect(page.getByText("4 deals won")).toBeVisible();
  await expect(page.getByTestId("this-month")).toHaveText("$70,000");
  await expect(page.getByTestId("open-total")).toHaveText("$38,000");
});
