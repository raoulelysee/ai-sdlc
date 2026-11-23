import { card, column, drag, expectTotals } from "./board";
import { expect, test } from "./fixtures";
import { row } from "./helpers";

test.use({ book: "mini" });

test("SC4 drag changes stage and probability, and the Deals table shows both", async ({ page }) => {
  await page.goto("/pipeline");
  await drag(page, card(page, 3), column(page, "negotiation").locator(".cards"));

  await expect(column(page, "negotiation").getByTestId("card-3")).toBeVisible();
  await expect(card(page, 3)).toContainText("75%");
  await expect(page.getByText("Charlie moved to Negotiation · probability now 75%")).toBeVisible();

  await page.getByRole("navigation", { name: "Sections" }).getByRole("link", { name: "Deals" }).click();
  await expect(row(page, "Deals", "Charlie")).toContainText("Negotiation");
  await expect(row(page, "Deals", "Charlie")).toContainText("75%");
});

test("SC4 keyboard: Space, arrow right, Space moves Alpha to Qualified at 25%", async ({ page }) => {
  await page.goto("/pipeline");
  await card(page, 1).focus();
  await page.keyboard.press("Space");
  await expect(card(page, 1)).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("ArrowRight");
  await expect(column(page, "qualified").getByTestId("card-1")).toBeAttached();
  await page.keyboard.press("Space");
  await expect(column(page, "qualified").getByTestId("card-1")).toBeVisible();
  await expect(card(page, 1)).toContainText("25%");
});

test("SC4 dragging Delta to Won closes it today and lowers the open totals", async ({ page }) => {
  await page.goto("/pipeline");
  await expectTotals(page, "$78,000", "$32,000");
  await drag(page, card(page, 4), column(page, "won").locator(".cards"), 0.1);
  await expect(column(page, "won").getByTestId("card-4")).toContainText("18 Nov 2026");
  await expectTotals(page, "$70,000", "$26,000");
});
