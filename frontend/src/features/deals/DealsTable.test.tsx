import { screen, within } from "@testing-library/react";
import * as mini from "../../test/miniBook";
import { renderApp } from "../../test/render";
import { DealsTable } from "./DealsPage";

const rowOf = (name: string) =>
  screen.getAllByRole("row").find((r) => within(r).queryAllByRole("cell")[0]?.textContent?.startsWith(name))!;

test("R4.5 late deals stand out; missing contact and organization read plainly", () => {
  const noOrg = { ...mini.deals[3], id: 50, name: "Loose", organization_id: null, organization_name: null };
  renderApp(<DealsTable data={[...mini.deals, noOrg]} search="" />);

  const bravo = rowOf("Bravo");
  expect(within(bravo).getByText("Late")).toHaveClass("tag-late");
  expect(within(bravo).getByText("10 Nov 2026")).toHaveClass("late-date");

  const charlie = rowOf("Charlie");
  expect(within(charlie).queryByText("Late")).toBeNull();
  expect(within(charlie).getByText("30 Nov 2026")).not.toHaveClass("late-date");

  const echo = rowOf("Echo"); // won, close date in the past: not late
  expect(within(echo).queryByText("Late")).toBeNull();

  const delta = rowOf("Delta");
  expect(within(delta).getAllByRole("cell")[2]).toHaveTextContent("—");

  expect(within(rowOf("Loose")).getByText("No organization")).toBeInTheDocument();
});
