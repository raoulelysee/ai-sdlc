import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { renderApp } from "../../test/render";
import { server } from "../../test/server";
import { PipelinePage } from "./PipelinePage";

const column = (name: string) => within(screen.getByRole("region", { name }));
const cardNames = (stage: string) =>
  column(stage)
    .queryAllByRole("button", { name: /,/ })
    .map((c) => c.getAttribute("aria-label")?.split(",")[0]);

test("shows each stage with its deals and the open totals", async () => {
  renderApp(<PipelinePage />);
  expect(await screen.findByRole("region", { name: "Proposal" })).toBeInTheDocument();
  expect(cardNames("New")).toEqual(["Alpha"]);
  expect(cardNames("Won")).toHaveLength(4);
  expect(screen.getByTestId("open-count")).toHaveTextContent("4");
  expect(screen.getByTestId("open-value")).toHaveTextContent("78,000");
  expect(screen.getByTestId("expected-proposal")).toHaveTextContent("20,000");
});

test("the Late chip keeps only late deals and says totals still include all", async () => {
  const user = userEvent.setup();
  renderApp(<PipelinePage />);
  await screen.findByRole("region", { name: "Proposal" });
  await user.click(screen.getByRole("button", { name: /^Late/ }));
  expect(screen.getByRole("button", { name: /^Late/ })).toHaveAttribute("aria-pressed", "true");
  expect(cardNames("Qualified")).toEqual(["Bravo"]);
  expect(cardNames("New")).toEqual([]);
  expect(screen.getByText(/A filter is on/)).toHaveTextContent("showing 1 of 9 deals");
  expect(screen.getByTestId("open-count")).toHaveTextContent("4");

  await user.click(screen.getByRole("button", { name: "All deals" }));
  expect(screen.queryByText(/A filter is on/)).not.toBeInTheDocument();
});

test("the card filter narrows by name", async () => {
  const user = userEvent.setup();
  renderApp(<PipelinePage />);
  await screen.findByRole("region", { name: "Proposal" });
  await user.type(screen.getByRole("searchbox", { name: "Filter cards" }), "charl");
  expect(cardNames("Proposal")).toEqual(["Charlie"]);
  expect(cardNames("New")).toEqual([]);
});

test("the plus on a column opens a new deal at that stage", async () => {
  const user = userEvent.setup();
  renderApp(<PipelinePage />);
  await user.click(await screen.findByRole("button", { name: "Add a deal at Proposal" }));
  expect(await screen.findByLabelText("Stage")).toHaveValue("proposal");
});

test("empty columns say so", async () => {
  server.use(http.get("/api/deals", () => HttpResponse.json([])));
  renderApp(<PipelinePage />);
  expect(await screen.findAllByText("No deals at this stage yet")).toHaveLength(4);
  expect(screen.getAllByText("None yet")).toHaveLength(2);
});

test("says so when the pipeline can't be loaded", async () => {
  server.use(http.get("/api/deals", () => new HttpResponse(null, { status: 500 })));
  renderApp(<PipelinePage />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load the pipeline");
});
