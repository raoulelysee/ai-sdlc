import { card, column, drag } from "./board";
import { expect, test } from "./fixtures";

test.use({ book: "mini" });

test("SC5 a drag adds 'Moved from Proposal to Negotiation' at the top of Charlie's timeline", async ({ page }) => {
  await page.goto("/pipeline");
  await drag(page, card(page, 3), column(page, "negotiation").locator(".cards"));
  await expect(page.getByText("Charlie moved to Negotiation · probability now 75%")).toBeVisible();

  await card(page, 3).click();
  await expect(page.getByRole("heading", { level: 1, name: "Charlie" })).toBeVisible();
  await expect(page.getByRole("list", { name: "Timeline" }).getByRole("listitem").first()).toContainText(
    "Moved from Proposal to Negotiation",
  );
});
