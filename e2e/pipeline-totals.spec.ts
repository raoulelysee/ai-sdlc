import { card, column, drag, expectTotals } from "./board";
import { expect, test } from "./fixtures";

test.use({ book: "mini" });

test("SC4 totals change before the move request returns", async ({ page }) => {
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  let answered = false;
  await page.route("**/api/deals/3/move", async (route) => {
    await held;
    await route.continue();
    answered = true;
  });
  await page.goto("/pipeline");
  await expectTotals(page, "$78,000", "$32,000");
  await drag(page, card(page, 3), column(page, "negotiation").locator(".cards"));

  // Negotiation is now 8,000 + 40,000; open expected 1,000 + 5,000 + 36,000.
  await expect(page.getByTestId("value-negotiation")).toHaveText("$48,000");
  await expect(page.getByTestId("expected-negotiation")).toHaveText("$36,000");
  await expectTotals(page, "$78,000", "$42,000");
  expect(answered).toBe(false);
  release();
  await expect(page.getByText("Charlie moved to Negotiation · probability now 75%")).toBeVisible();
});

test("SC4 a failed save puts the card and the totals back and says so", async ({ page, allow }) => {
  allow(500, "/api/deals/3/move");
  await page.route("**/api/deals/3/move", (route) => route.fulfill({ status: 500, json: { detail: "Server error" } }));
  await page.goto("/pipeline");
  await drag(page, card(page, 3), column(page, "negotiation").locator(".cards"));

  await expect(page.getByText("Couldn't save the move. Try again.")).toBeVisible();
  await expect(column(page, "proposal").getByTestId("card-3")).toBeVisible();
  await expect(page.getByTestId("value-proposal")).toHaveText("$40,000");
  await expectTotals(page, "$78,000", "$32,000");
});
