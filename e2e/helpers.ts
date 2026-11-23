import { expect, type Locator, type Page } from "@playwright/test";

export function table(page: Page, name: string): Locator {
  return page.getByRole("table", { name });
}

/** Data rows of a table (skips the header row and spacer rows). */
export function dataRows(page: Page, name: string): Locator {
  return table(page, name).locator("tbody tr:has(td)");
}

/** Text of one column for every data row, in screen order. */
export async function columnTexts(page: Page, tableName: string, column: number): Promise<string[]> {
  return dataRows(page, tableName).evaluateAll(
    (rows, col) => rows.map((r) => (r.querySelectorAll("td")[col] as HTMLElement | undefined)?.innerText.trim() ?? ""),
    column,
  );
}

export function row(page: Page, tableName: string, text: string): Locator {
  return dataRows(page, tableName).filter({ hasText: text });
}

export async function search(page: Page, label: string, text: string) {
  const box = page.getByRole("searchbox", { name: label });
  await box.fill(text);
}

export function panel(page: Page): Locator {
  return page.getByRole("dialog");
}

export async function save(page: Page) {
  await panel(page).getByRole("button", { name: "Save" }).click();
  await expect(panel(page)).toBeHidden();
}

/** Choose an option in a searchable picker. */
export async function pick(page: Page, label: string, text: string) {
  await page.getByLabel(label, { exact: true }).click();
  await page.getByRole("combobox", { name: /^Search/ }).fill(text);
  await page.getByRole("option", { name: new RegExp(text) }).first().click();
}

export const money = (text: string) => Number(text.replace(/[^0-9.-]/g, ""));

export function isSorted<T>(values: T[], compare: (a: T, b: T) => number): boolean {
  return values.every((v, i) => i === 0 || compare(values[i - 1], v) <= 0);
}

export const textCompare = (a: string, b: string) => a.localeCompare(b, "en", { sensitivity: "base" });

/** Record every POST, PATCH and DELETE to /api. */
export function trackWrites(page: Page): string[] {
  const writes: string[] = [];
  page.on("request", (req) => {
    if (req.url().includes("/api/") && req.method() !== "GET") writes.push(`${req.method()} ${new URL(req.url()).pathname}`);
  });
  return writes;
}
