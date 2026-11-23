import { column, expectTotals } from "./board";
import { expect, test } from "./fixtures";
import { panel, pick, save } from "./helpers";

test.use({ book: "mini" });

test("SC4 '+' on Qualified adds a deal at that stage", async ({ page }) => {
  await page.goto("/pipeline");
  await expectTotals(page, "$78,000", "$32,000");
  await page.getByRole("button", { name: "Add a deal at Qualified" }).click();

  await expect(panel(page).getByLabel("Stage")).toHaveValue("qualified");
  await expect(panel(page).getByLabel("Probability, %")).toHaveValue("25");
  await panel(page).getByLabel("Name").fill("New lead deal");
  await pick(page, "Organization", "Cobalt Labs");
  await panel(page).getByLabel("Value, USD").fill("9000");
  await save(page);

  await expect(column(page, "qualified")).toContainText("New lead deal");
  await expectTotals(page, "$87,000", "$34,250");
});
