import { expect, test } from "./fixtures";
import { row } from "./helpers";

test.use({ book: "mini" });

test("R4.5 Bravo has the Late tag and a Raspberry date; Charlie doesn't", async ({ page }) => {
  await page.goto("/deals");
  const bravo = row(page, "Deals", "Bravo");
  await expect(bravo.getByText("Late", { exact: true })).toBeVisible();
  const bravoDate = bravo.getByText("10 Nov 2026");
  await expect(bravoDate).toHaveCSS("color", "rgb(200, 40, 79)");

  const charlie = row(page, "Deals", "Charlie");
  await expect(charlie.getByText("Late", { exact: true })).toHaveCount(0);
  await expect(charlie.getByText("30 Nov 2026")).not.toHaveCSS("color", "rgb(200, 40, 79)");
});
