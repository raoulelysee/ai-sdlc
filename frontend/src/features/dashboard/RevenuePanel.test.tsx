import { screen } from "@testing-library/react";
import * as mini from "../../test/miniBook";
import { renderApp } from "../../test/render";
import { RevenuePanel } from "./RevenuePanel";

test("headline figures from the mini book", () => {
  renderApp(<RevenuePanel data={mini.dashboard} chartWidth={700} />);
  expect(screen.getByTestId("revenue-12m")).toHaveTextContent("$49,000");
  expect(screen.getByText("3 deals won")).toBeInTheDocument();
  expect(screen.getByTestId("this-month")).toHaveTextContent("$30,000");
  expect(screen.getByText("$18,000 more than October")).toBeInTheDocument();
  expect(screen.getByTestId("win-rate")).toHaveTextContent("75%");
  expect(screen.getByText("3 won · 1 lost")).toBeInTheDocument();
});

test("a win rate of null reads 'No closed deals yet', never 0%", () => {
  const empty = {
    ...mini.dashboard,
    months: mini.dashboard.months.map((m) => ({ ...m, revenue: 0, won: 0, lost: 0 })),
    revenue_12m: 0,
    won_12m: 0,
    lost_12m: 0,
    win_rate: null,
    this_month: 0,
    last_month: 0,
  };
  renderApp(<RevenuePanel data={empty} chartWidth={700} />);
  expect(screen.getByText("No closed deals yet")).toBeInTheDocument();
  expect(screen.queryByText("0%")).toBeNull();
  expect(screen.getByText("No deals won in the last 12 months yet.")).toBeInTheDocument();
  expect(screen.getByText("Same as October")).toBeInTheDocument();
});
