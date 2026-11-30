import { screen, within } from "@testing-library/react";
import * as mini from "../../test/miniBook";
import { renderApp } from "../../test/render";
import { OpenPipelineBar } from "./OpenPipelineBar";

test("segment widths follow each stage's share of open value; the late line links to the Late filter", () => {
  renderApp(<OpenPipelineBar open={mini.dashboard.open} />);
  expect(screen.getByTestId("segment-new")).toHaveStyle({ width: "13%" });
  expect(screen.getByTestId("segment-qualified")).toHaveStyle({ width: "26%" });
  expect(screen.getByTestId("segment-proposal")).toHaveStyle({ width: "51%" });
  expect(screen.getByTestId("segment-negotiation")).toHaveStyle({ width: "10%" });

  const late = screen.getByRole("link", { name: "1 deal past its close date" });
  expect(late).toHaveAttribute("href", "/pipeline?filter=late");
  expect(screen.getByTestId("open-total")).toHaveTextContent("$78,000");
  expect(screen.getByTestId("open-expected-total")).toHaveTextContent("$32,000");
  expect(screen.getByText("Open total, 4 deals")).toBeInTheDocument();
});

test("an empty stage keeps a 4px stub and shows $0", () => {
  const open = {
    ...mini.dashboard.open,
    stages: mini.dashboard.open.stages.map((s) =>
      s.stage === "qualified" ? { ...s, count: 0, value: 0, expected: 0, share: 0 } : s,
    ),
    late: 0,
  };
  renderApp(<OpenPipelineBar open={open} />);
  expect(screen.getByTestId("segment-qualified")).toHaveStyle({ width: "4px" });
  const qualified = screen.getByRole("button", { name: "Qualified, open the board" });
  expect(within(qualified).getByText("$0", { selector: ".v" })).toBeInTheDocument();
  expect(screen.queryByText(/past (its|their) close date/)).toBeNull();
});
