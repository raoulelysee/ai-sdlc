import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as mini from "../../test/miniBook";
import { renderApp } from "../../test/render";
import { RevenuePanel } from "./RevenuePanel";

test("View as table shows the same 12 values as the chart", async () => {
  const user = userEvent.setup();
  renderApp(<RevenuePanel data={mini.dashboard} chartWidth={700} />);
  await user.click(screen.getByRole("button", { name: "View as table" }));

  const table = screen.getByRole("table", { name: "Revenue won per month" });
  const rows = within(table).getAllByRole("row").slice(1);
  expect(rows).toHaveLength(12);
  const cells = rows.map((r) =>
    within(r)
      .getAllByRole("cell")
      .map((c) => c.textContent),
  );
  expect(cells[0]).toEqual(["Dec 2025", "$7,000", "1", "0"]);
  expect(cells[9]).toEqual(["Sep 2026", "$0", "0", "1"]);
  expect(cells[10]).toEqual(["Oct 2026", "$12,000", "1", "0"]);
  expect(cells[11]).toEqual(["Nov 2026 · so far", "$30,000", "1", "0"]);
  expect(cells.map((c) => c[1])).toEqual(mini.dashboard.months.map((m) => `$${m.revenue.toLocaleString("en-US")}`));

  await user.click(screen.getByRole("button", { name: "View as chart" }));
  expect(screen.queryByRole("table")).toBeNull();
});
