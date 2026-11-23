import { expect, test } from "./fixtures";
import { columnTexts, dataRows, isSorted, panel, pick, row, save, search, textCompare } from "./helpers";

test("SC2 contacts: add a lead, find, sort, edit, keep after refresh, delete", async ({ page, api }) => {
  const orgs = await api<Array<{ id: number; name: string; contacts_count: number }>>("GET", "/organizations");
  const org = orgs.find((o) => o.contacts_count >= 2)!;

  await page.goto("/contacts");
  await page.getByRole("button", { name: "New contact" }).click();
  await panel(page).getByLabel("Name").fill("Zed Tester");
  await expect(panel(page).getByLabel("Status")).toHaveValue("lead");
  await pick(page, "Organization (optional)", org.name);
  await panel(page).getByLabel("Email").fill("zed@example.com");
  await save(page);

  await search(page, "Search contacts", "zed tester");
  await expect(dataRows(page, "Contacts")).toHaveCount(1);
  await expect(row(page, "Contacts", "Zed Tester")).toContainText("Lead");
  await expect(row(page, "Contacts", "Zed Tester")).toContainText(org.name);
  await search(page, "Search contacts", "");

  await page.getByRole("columnheader", { name: "Name" }).getByRole("button").click();
  expect(isSorted(await columnTexts(page, "Contacts", 0), textCompare)).toBe(true);
  await page.getByRole("columnheader", { name: "Organization" }).getByRole("button").click();
  await page.getByRole("columnheader", { name: "Organization" }).getByRole("button").click();
  const orgNames = (await columnTexts(page, "Contacts", 2)).filter((n) => n !== "No organization");
  expect(isSorted(orgNames, (a, b) => textCompare(b, a))).toBe(true);

  await page.getByRole("button", { name: "Edit Zed Tester" }).click();
  await panel(page).getByLabel("Job title").fill("Buyer");
  await panel(page).getByLabel("Status").selectOption("qualified");
  await save(page);
  await page.reload();
  await search(page, "Search contacts", "zed tester");
  await expect(row(page, "Contacts", "Zed Tester")).toContainText("Buyer");
  await expect(row(page, "Contacts", "Zed Tester")).toContainText("Qualified");

  await page.getByRole("button", { name: "Delete Zed Tester" }).click();
  await expect(page.getByRole("alertdialog")).toContainText("Delete Zed Tester? Their 0 deals will be kept with no main contact.");
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await page.reload();
  await search(page, "Search contacts", "zed tester");
  await expect(page.getByText('No contacts match "zed tester"')).toBeVisible();

  // Deleting an organization keeps its contacts, with no organization.
  const people = (await api<Array<{ name: string; organization_id: number | null }>>("GET", "/contacts")).filter(
    (c) => c.organization_id === org.id,
  );
  await page.goto("/organizations");
  await page.getByRole("button", { name: `Delete ${org.name}` }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByRole("alertdialog")).toBeHidden();
  await page.goto("/contacts");
  for (const person of people) {
    await search(page, "Search contacts", person.name);
    await expect(row(page, "Contacts", person.name).first()).toContainText("No organization");
  }
});
