import { card, cardIds, cardsIn, column, drag } from "./board";
import { expect, test } from "./fixtures";

// A tall window so every card of a sample column is on screen without scrolling.
test.use({ viewport: { width: 1440, height: 1700 } });

/** Sample book: drop at the top, middle and bottom of a column, then into another column; refresh after each. */
test("SC4 a card stays exactly where it was dropped, also after a refresh", async ({ page }) => {
  await page.goto("/pipeline");
  const start = await cardIds(page, "new");
  expect(start.length).toBeGreaterThanOrEqual(6);

  async function dropAndCheck(id: number, stage: string, targetIndex: number, at: number) {
    const target = cardsIn(page, stage).nth(targetIndex);
    await drag(page, card(page, id), target, at);
    await expect(column(page, stage).getByTestId(`card-${id}`)).toBeVisible();
    await page.waitForLoadState("networkidle");
    const before = await cardIds(page, stage);
    await page.reload();
    await expect(cardsIn(page, stage).first()).toBeVisible();
    expect(await cardIds(page, stage)).toEqual(before);
    return before;
  }

  // The last card to the top.
  const last = start[start.length - 1];
  let order = await dropAndCheck(last, "new", 0, 0.2);
  expect(order[0]).toBe(last);

  // The top card to the middle.
  const mover = order[0];
  order = await dropAndCheck(mover, "new", 3, 0.8);
  expect(order.indexOf(mover)).toBeGreaterThan(0);
  expect(order.indexOf(mover)).toBeLessThan(order.length - 1);

  // A middle card to the bottom.
  const middle = order[2];
  order = await dropAndCheck(middle, "new", order.length - 1, 0.95);
  expect(order[order.length - 1]).toBe(middle);

  // Into the middle of another column.
  const traveller = order[1];
  const proposal = await cardIds(page, "proposal");
  order = await dropAndCheck(traveller, "proposal", Math.floor(proposal.length / 2), 0.5);
  const at = order.indexOf(traveller);
  expect(at).toBeGreaterThan(0);
  expect(at).toBeLessThan(order.length - 1);
});
