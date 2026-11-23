import { cardsIn } from "./board";
import { expect, test } from "./fixtures";

/** Sample book: 6 late deals. */
test("R7.5-R7.8 the Late filter: its count, only late cards, totals for all deals, kept in the URL", async ({ page }) => {
  await page.goto("/pipeline");
  const late = page.getByRole("button", { name: /^Late/ });
  // Wait for the board's data before reading the totals, or they can still be the "$0" placeholder.
  await expect(late).toHaveText(/Late\s*6/);
  await expect(page.getByTestId("open-value")).not.toHaveText("$0");
  const totalsBefore = await page.getByTestId("open-value").innerText();

  await late.click();
  await expect(page).toHaveURL(/\?filter=late$/);
  const cards = page.locator("[data-testid^=card-]");
  await expect(cards).toHaveCount(6);
  for (const c of await cards.all()) await expect(c.getByText("Late", { exact: true })).toBeVisible();
  await expect(cardsIn(page, "won")).toHaveCount(0);
  await expect(cardsIn(page, "lost")).toHaveCount(0);
  await expect(page.getByRole("status").filter({ hasText: "A filter is on" })).toContainText("Totals include all deals");
  await expect(page.getByTestId("open-value")).toHaveText(totalsBefore);

  await page.reload();
  await expect(page.getByRole("button", { name: /^Late/ })).toHaveAttribute("aria-pressed", "true");
  await expect(cards).toHaveCount(6);

  const name = (await cards.first().locator(".t").innerText()).trim();
  await page.getByRole("searchbox", { name: "Filter cards" }).fill(name);
  const narrowed = await cards.count();
  expect(narrowed).toBeGreaterThanOrEqual(1);
  expect(narrowed).toBeLessThanOrEqual(6);
  for (const c of await cards.all()) await expect(c).toContainText(name);

  await page.getByRole("searchbox", { name: "Filter cards" }).fill("");
  await page.getByRole("button", { name: "All deals" }).click();
  await expect(page).toHaveURL(/\/pipeline$/);
  await expect(page.getByRole("status").filter({ hasText: "A filter is on" })).toHaveCount(0);
  expect(await cards.count()).toBeGreaterThan(6);
});
