import { expect, test } from "./fixtures";
import { panel, pick, row, save, search } from "./helpers";

test("SC2 a new deal is still there after the backend restarts", async ({ page, api, restartBackend }) => {
  const org = (await api<Array<{ name: string }>>("GET", "/organizations"))[0];
  await page.goto("/deals");
  await page.getByRole("main").getByRole("button", { name: "New deal" }).click();
  await panel(page).getByLabel("Name").fill("Restart-proof deal");
  await pick(page, "Organization", org.name);
  await panel(page).getByLabel("Value, USD").fill("12500");
  await save(page);

  await restartBackend();
  await page.reload();
  await search(page, "Search deals", "restart-proof");
  await expect(row(page, "Deals", "Restart-proof deal")).toContainText("$12,500");
});
