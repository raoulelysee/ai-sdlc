import { expect, test } from "./fixtures";
import { dataRows, row, search } from "./helpers";

test("SC2 the seed command brings the sample data back", async ({ page, api, runSeed }) => {
  const fresh = await api<Array<{ name: string }>>("GET", "/organizations");
  const victim = fresh[3].name;

  await page.goto("/organizations");
  await page.getByRole("button", { name: `Delete ${victim}` }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("alertdialog")).toBeHidden();
  await expect(dataRows(page, "Organizations")).toHaveCount(fresh.length - 1);

  runSeed();
  await page.reload();
  await expect(dataRows(page, "Organizations")).toHaveCount(fresh.length);
  await search(page, "Search organizations", victim);
  await expect(row(page, "Organizations", victim)).toBeVisible();
  expect(await api("GET", "/organizations")).toEqual(fresh);
});
