import { expect, test } from "./fixtures";
import { columnTexts, dataRows, isSorted, money, panel, row, save, search, textCompare } from "./helpers";

test("SC2 organizations: add, find, sort, edit, keep after refresh, delete", async ({ page }) => {
  await page.goto("/organizations");
  await expect(dataRows(page, "Organizations")).toHaveCount(40);

  // Add
  await page.getByRole("button", { name: "New organization" }).click();
  await panel(page).getByLabel("Name").fill("Test Org");
  await panel(page).getByLabel("Website").fill("testorg.com");
  await save(page);
  await expect(row(page, "Organizations", "Test Org")).toBeVisible();

  // Find
  await search(page, "Search organizations", "test org");
  await expect(dataRows(page, "Organizations")).toHaveCount(1);
  await expect(dataRows(page, "Organizations").first()).toContainText("testorg.com");
  await search(page, "Search organizations", "");

  // Sort by name, then by open pipeline value
  await page.getByRole("columnheader", { name: "Name" }).getByRole("button").click();
  expect(isSorted(await columnTexts(page, "Organizations", 0), textCompare)).toBe(true);
  await page.getByRole("columnheader", { name: "Open pipeline" }).getByRole("button").click();
  const values = (await columnTexts(page, "Organizations", 5)).map(money);
  expect(isSorted(values, (a, b) => a - b)).toBe(true);
  await page.getByRole("columnheader", { name: "Open pipeline" }).getByRole("button").click();
  expect(isSorted((await columnTexts(page, "Organizations", 5)).map(money), (a, b) => b - a)).toBe(true);

  // Edit, then refresh
  await page.getByRole("button", { name: "Edit Test Org" }).click();
  await panel(page).getByLabel("Industry").fill("Consulting");
  await save(page);
  await page.reload();
  await search(page, "Search organizations", "test org");
  await expect(row(page, "Organizations", "Test Org")).toContainText("Consulting");

  // Delete: the dialog names the counts
  await page.getByRole("button", { name: "Delete Test Org" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText(
    "Delete Test Org? Its 0 contacts and 0 deals will be kept with no organization. Its 0 activities will be deleted.",
  );
  await dialog.getByRole("button", { name: "Delete" }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await search(page, "Search organizations", "test org");
  await expect(page.getByText('No organizations match "test org"')).toBeVisible();
});
