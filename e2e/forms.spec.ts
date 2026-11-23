import { expect, test } from "./fixtures";
import { panel, trackWrites } from "./helpers";

const CASES = [
  { open: "/contacts", button: "New contact", field: "Email", value: "dana@", message: "Enter an email, like dana@example.com" },
  { open: "/organizations", button: "New organization", field: "Website", value: "acme", message: "Enter a web address, like acme.com" },
  { open: "/deals", button: "New deal", field: "Value, USD", value: "-5", message: "Value must be 0 or more" },
  { open: "/deals", button: "New deal", field: "Probability, %", value: "120", message: "Probability must be from 0 to 100" },
];

for (const c of CASES) {
  test(`R5.2 ${c.field} "${c.value}" shows its message and nothing is sent`, async ({ page }) => {
    const writes = trackWrites(page);
    await page.goto(c.open);
    await page.getByRole("main").getByRole("button", { name: c.button }).click();
    await panel(page).getByLabel("Name").fill("Checked record");
    const field = panel(page).getByLabel(c.field, { exact: true });
    await field.fill(c.value);
    await field.blur();

    const message = panel(page).getByText(c.message);
    await expect(message).toBeVisible();
    await expect(field).toHaveAttribute("aria-invalid", "true");
    const describedBy = await field.getAttribute("aria-describedby");
    expect(describedBy).toBeTruthy();
    await expect(page.locator(`#${describedBy}`)).toHaveText(c.message);

    await panel(page).getByRole("button", { name: "Save" }).click();
    await expect(message).toBeVisible();
    await expect(panel(page)).toBeVisible();
    expect(writes).toEqual([]);
  });
}
