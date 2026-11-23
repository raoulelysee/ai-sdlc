import { expect, test } from "./fixtures";
import { panel, save } from "./helpers";

test.use({ book: "mini" });

test("SC5 changing Charlie's stage in the form adds the stage change and sets 75%", async ({ page }) => {
  await page.goto("/deals/3");
  await page.getByRole("button", { name: "Edit Charlie" }).click();
  await panel(page).getByLabel("Stage").selectOption("negotiation");
  await save(page);

  const first = page.getByRole("list", { name: "Timeline" }).getByRole("listitem").first();
  await expect(first).toContainText("Moved from Proposal to Negotiation");
  await expect(first.getByRole("button")).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Details" })).toContainText("75%");
});
