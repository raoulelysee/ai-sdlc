import { expect, test } from "./fixtures";
import { row } from "./helpers";

test.use({ book: "mini" });

test("SC3 Acme lists its records; Dana links back to Acme; Bravo shows Late", async ({ page }) => {
  await page.goto("/organizations");
  await row(page, "Organizations", "Acme Corp").click();
  await expect(page).toHaveURL(/\/organizations\/1$/);
  await expect(page.getByRole("heading", { level: 1, name: "Acme Corp" })).toBeVisible();

  const contacts = page.getByRole("list", { name: "Contacts" });
  await expect(contacts.getByRole("link")).toHaveText(["Dana Ruiz", "Tom Becker"]);
  const deals = page.getByRole("list", { name: "Deals" });
  await expect(deals.getByRole("link")).toHaveText(["Alpha", "Bravo", "Echo", "Golf"], { useInnerText: true });
  const timeline = page.getByRole("list", { name: "Timeline" }).getByRole("listitem");
  await expect(timeline).toHaveCount(4);
  await expect(timeline.first()).toContainText("Call Tom about the security review");

  await contacts.getByRole("link", { name: "Dana Ruiz" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Dana Ruiz" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Acme Corp" })).toHaveAttribute("href", "/organizations/1");

  await page.getByRole("list", { name: "Deals" }).getByRole("link", { name: "Bravo" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Bravo" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Details" }).getByText("Late", { exact: true })).toBeVisible();
});

test("SC3 a new deal from Acme's page opens with Acme chosen", async ({ page }) => {
  await page.goto("/organizations/1");
  await page.getByRole("main").getByRole("button", { name: "New deal" }).click();
  await expect(page.getByRole("dialog").getByLabel("Organization", { exact: true })).toHaveText("Acme Corp");
});

test("SC3 rows open their record pages from every table", async ({ page }) => {
  await page.goto("/contacts");
  await row(page, "Contacts", "Priya Shah").click();
  await expect(page.getByRole("heading", { level: 1, name: "Priya Shah" })).toBeVisible();
  await page.goto("/deals");
  await row(page, "Deals", "Charlie").click();
  await expect(page.getByRole("heading", { level: 1, name: "Charlie" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Bluefin Travel" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Priya Shah" }).first()).toBeVisible();
});
