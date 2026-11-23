import { expect, test } from "./fixtures";
import { columnTexts, dataRows, isSorted, money, panel, pick, row, save, search, textCompare } from "./helpers";

test("SC2 deals: add, find, sort, edit, keep after refresh, delete; probability follows the stage", async ({ page, api }) => {
  const org = (await api<Array<{ name: string }>>("GET", "/organizations"))[0];

  await page.goto("/deals");
  await page.getByRole("main").getByRole("button", { name: "New deal" }).click();
  await panel(page).getByLabel("Name").fill("Zulu rollout");
  await pick(page, "Organization", org.name);
  await panel(page).getByLabel("Stage").selectOption("proposal");
  await expect(panel(page).getByLabel("Probability, %")).toHaveValue("50");
  await panel(page).getByLabel("Value, USD").fill("64000");
  await panel(page).getByLabel("Close date").fill("2027-01-15");
  await save(page);

  await search(page, "Search deals", "zulu");
  await expect(dataRows(page, "Deals")).toHaveCount(1);
  const zulu = row(page, "Deals", "Zulu rollout");
  await expect(zulu).toContainText("Proposal");
  await expect(zulu).toContainText("$64,000");
  await expect(zulu).toContainText("50%");
  await expect(zulu).toContainText("$32,000");
  await search(page, "Search deals", "");

  await page.getByRole("columnheader", { name: "Value" }).getByRole("button").click();
  expect(isSorted((await columnTexts(page, "Deals", 4)).map(money), (a, b) => a - b)).toBe(true);
  await page.getByRole("columnheader", { name: "Name" }).getByRole("button").click();
  expect(isSorted(await columnTexts(page, "Deals", 0).then((t) => t.map((x) => x.replace(/Late$/, "").trim())), textCompare)).toBe(true);

  await page.getByRole("button", { name: "Edit Zulu rollout" }).click();
  await panel(page).getByLabel("Stage").selectOption("negotiation");
  await expect(panel(page).getByLabel("Probability, %")).toHaveValue("75");
  await save(page);
  await page.reload();
  await search(page, "Search deals", "zulu");
  await expect(row(page, "Deals", "Zulu rollout")).toContainText("Negotiation");
  await expect(row(page, "Deals", "Zulu rollout")).toContainText("75%");

  await page.getByRole("button", { name: "Delete Zulu rollout" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Delete Zulu rollout? Its 1 activity will be deleted.");
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await page.reload();
  await search(page, "Search deals", "zulu");
  await expect(page.getByText('No deals match "zulu"')).toBeVisible();
});
