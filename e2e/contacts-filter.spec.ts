import { expect, test } from "./fixtures";
import { columnTexts, dataRows } from "./helpers";

test("SC3 each status chip shows only that status, and its count equals the rows", async ({ page }) => {
  await page.goto("/contacts");
  const chips = page.getByRole("group", { name: "Filter by status" });
  await expect(dataRows(page, "Contacts").first()).toBeVisible();

  for (const status of ["Lead", "Qualified", "Customer"]) {
    const chip = chips.getByRole("button", { name: new RegExp(`^${status}`) });
    await chip.click();
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    const count = Number((await chip.locator("b").innerText()).replace(/,/g, ""));
    await expect(dataRows(page, "Contacts")).toHaveCount(count);
    const statuses = await columnTexts(page, "Contacts", 1);
    expect(new Set(statuses)).toEqual(new Set([status]));
  }

  const all = chips.getByRole("button", { name: /^All/ });
  await all.click();
  await expect(dataRows(page, "Contacts")).toHaveCount(Number(await all.locator("b").innerText()));
});
