import type { Locator, Page } from "@playwright/test";
import { card, cardIds, cardsIn, column } from "./board";
import { expect, test } from "./fixtures";

// The page fills the window, so columns get wider on big screens. With corner-based targeting alone, a mouse
// resting in the gap between two columns made the card bounce between them ("Maximum update depth exceeded")
// and the drop was lost. Each drag below stops in every gap it crosses, at its top, middle and bottom.
const ORDER = ["new", "qualified", "proposal", "negotiation"];

async function dragThroughGaps(page: Page, source: Locator, target: Locator, toStage: string, at: number, gapHeight: number) {
  await source.scrollIntoViewIfNeeded();
  const from = (await source.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + from.width / 2 + 8, from.y + from.height / 2 + 8, { steps: 4 });
  for (let i = 0; i < ORDER.indexOf(toStage); i++) {
    const left = (await column(page, ORDER[i]).boundingBox())!;
    const right = (await column(page, ORDER[i + 1]).boundingBox())!;
    const x = (left.x + left.width + right.x) / 2;
    const y = right.y + right.height * gapHeight;
    await page.mouse.move(x, y, { steps: 6 });
    await page.mouse.move(x, y + 3, { steps: 3 }); // rest in the gap for a few events
  }
  const to = (await target.boundingBox())!;
  await page.mouse.move(to.x + to.width / 2, to.y + to.height * at, { steps: 10 });
  await page.mouse.move(to.x + to.width / 2, to.y + to.height * at + 1, { steps: 2 });
  await page.mouse.up();
}

for (const width of [1100, 1440, 1920, 2560]) {
  test.describe(`board ${width}px wide`, () => {
    test.use({ viewport: { width, height: 1400 } });

    test(`SC4 cards dragged across column gaps land where dropped (${width}px)`, async ({ page }) => {
      await page.goto("/pipeline");
      const news = await cardIds(page, "new");
      const moves = [
        { id: news[1], to: "qualified", index: "middle", at: 0.5, gap: 0.3 },
        { id: news[2], to: "proposal", index: "first", at: 0.2, gap: 0.5 },
        { id: news[3], to: "negotiation", index: "last", at: 0.9, gap: 0.7 },
      ] as const;

      for (const m of moves) {
        const ids = await cardIds(page, m.to);
        const n = m.index === "first" ? 0 : m.index === "last" ? ids.length - 1 : Math.floor(ids.length / 2);
        await dragThroughGaps(page, card(page, m.id), cardsIn(page, m.to).nth(n), m.to, m.at, m.gap);
        await expect(column(page, m.to).getByTestId(`card-${m.id}`)).toBeVisible();
      }

      await page.waitForLoadState("networkidle");
      await page.reload();
      for (const m of moves) await expect(column(page, m.to).getByTestId(`card-${m.id}`)).toBeVisible();
    });
  });
}
