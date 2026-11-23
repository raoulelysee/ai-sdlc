import { expect, test } from "./fixtures";

test.use({ book: "empty" });

test("with no data the dashboard keeps its shape and says so plainly", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  const line = page.getByRole("img", { name: /Line chart of revenue won/ });
  await expect(line.locator(".recharts-xAxis")).toBeVisible();
  await expect(line.getByText("No deals won in the last 12 months yet.")).toBeVisible();
  const bars = page.getByRole("img", { name: /Bar chart of deals won/ });
  await expect(bars.locator(".recharts-yAxis")).toBeVisible();
  await expect(bars.getByText("No deals won in the last 12 months yet.")).toBeVisible();
  await expect(page.getByText("No closed deals yet")).toBeVisible();
  await expect(page.getByText("Nothing due in the next 7 days")).toBeVisible();
  await expect(page.getByTestId("open-total")).toHaveText("$0");
});
