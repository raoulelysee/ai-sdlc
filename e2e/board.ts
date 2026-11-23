import { expect, type Locator, type Page } from "@playwright/test";

export const column = (page: Page, stage: string) => page.getByTestId(`column-${stage}`);
export const card = (page: Page, id: number) => page.getByTestId(`card-${id}`);
export const cardsIn = (page: Page, stage: string) => column(page, stage).locator("[data-testid^=card-]");

/** Drag with the mouse: pick up `source`, drop it over `target` at a vertical offset (0 = top edge, 1 = bottom edge). */
export async function drag(page: Page, source: Locator, target: Locator, at = 0.5) {
  await source.scrollIntoViewIfNeeded();
  const from = (await source.boundingBox())!;
  const to = (await target.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 8, from.y + from.height / 2 + 8, { steps: 4 });
  await page.mouse.move(to.x + to.width / 2, to.y + to.height * at, { steps: 12 });
  await page.mouse.move(to.x + to.width / 2, to.y + to.height * at + 1, { steps: 2 });
  await page.mouse.up();
}

export async function cardIds(page: Page, stage: string): Promise<number[]> {
  const ids = await cardsIn(page, stage).evaluateAll((els) => els.map((e) => Number(e.getAttribute("data-testid")!.slice(5))));
  return ids;
}

export async function expectTotals(page: Page, value: string, expected: string) {
  await expect(page.getByTestId("open-value")).toHaveText(value);
  await expect(page.getByTestId("open-expected")).toHaveText(expected);
}
