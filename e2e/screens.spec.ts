import { expect, test } from "./fixtures";

// SC1, SC7: every route opens without console errors; a screenshot of each goes to test-results/screens/ for the eye check.
const ROUTES: Array<[string, string]> = [
  ["dashboard", "/"],
  ["organizations", "/organizations"],
  ["contacts", "/contacts"],
  ["deals", "/deals"],
  ["pipeline", "/pipeline"],
];

for (const [name, path] of ROUTES) {
  test(`screen ${name}`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator(".skeleton")).toHaveCount(0);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: `test-results/screens/${name}.png`, fullPage: name === "dashboard" });
  });
}

test("screens of a record page and a form", async ({ page, api }) => {
  const org = (await api<Array<{ id: number }>>("GET", "/organizations"))[0];
  const deal = (await api<Array<{ id: number; stage: string }>>("GET", "/deals")).find((d) => d.stage === "proposal")!;
  const contact = (await api<Array<{ id: number }>>("GET", "/contacts"))[0];
  for (const [name, path] of [
    ["organization", `/organizations/${org.id}`],
    ["contact", `/contacts/${contact.id}`],
    ["deal", `/deals/${deal.id}`],
  ]) {
    await page.goto(path);
    await expect(page.locator(".skeleton")).toHaveCount(0);
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: `test-results/screens/${name}-page.png` });
  }
  await page.goto("/deals");
  await page.getByRole("main").getByRole("button", { name: "New deal" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Name is required")).toBeVisible();
  await page.screenshot({ path: "test-results/screens/deal-form.png" });
});
