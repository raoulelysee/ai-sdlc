import { expect, test } from "./fixtures";

test("SC1 the top bar opens each section and marks it current", async ({ page }) => {
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Sections" });
  await expect(nav.getByRole("link", { name: "Dashboard" })).toHaveAttribute("aria-current", "page");

  for (const [name, url] of [
    ["Organizations", "/organizations"],
    ["Contacts", "/contacts"],
    ["Deals", "/deals"],
    ["Pipeline", "/pipeline"],
    ["Dashboard", "/"],
  ] as const) {
    await nav.getByRole("link", { name }).click();
    await expect(page).toHaveURL(new RegExp(`${url}$`));
    await expect(nav.getByRole("link", { name })).toHaveAttribute("aria-current", "page");
  }
});
