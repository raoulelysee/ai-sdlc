import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { dashboardKey, useDashboard } from "../../api/hooks";
import * as mini from "../../test/miniBook";
import { renderApp } from "../../test/render";
import { server } from "../../test/server";
import { FollowUps } from "./FollowUps";

function Harness() {
  const { data } = useDashboard(mini.TODAY);
  return data ? <FollowUps groups={data.follow_ups} today={mini.TODAY} /> : null;
}

function setup() {
  const view = renderApp(<Harness />);
  view.client.setQueryData(dashboardKey(mini.TODAY), JSON.parse(JSON.stringify(mini.dashboard)));
  return view;
}

const overdueList = () => screen.getByRole("list", { name: /Overdue/ });

test("Overdue comes first with its count, then the next 7 days", async () => {
  setup();
  const headings = await screen.findAllByRole("heading", { level: 3 });
  expect(headings.map((h) => h.textContent)).toEqual(["1Overdue", "2Next 7 days"]);
  expect(within(overdueList()).getByText("Call Dana about seat count")).toBeInTheDocument();
  expect(within(overdueList()).getByText("1 day late")).toBeInTheDocument();
  expect(screen.getByText("today")).toBeInTheDocument(); // F2 is due on the 18th
});

test("Mark done removes the row at once and lowers the count", async () => {
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  server.use(
    http.patch("/api/activities/:id", async () => {
      await held;
      return HttpResponse.json({ ...mini.activities[0], done: true });
    }),
  );
  const user = userEvent.setup();
  setup();
  await user.click(await screen.findByRole("button", { name: "Mark done: Call Dana about seat count" }));
  expect(screen.queryByText("Call Dana about seat count")).toBeNull();
  expect(screen.getByText("Nothing overdue")).toBeInTheDocument();
  expect(screen.getByLabelText("0 overdue")).toBeInTheDocument();
  release();
});

test("a failed save brings the row back", async () => {
  server.use(http.patch("/api/activities/:id", () => HttpResponse.json({ detail: "boom" }, { status: 500 })));
  const user = userEvent.setup();
  setup();
  await user.click(await screen.findByRole("button", { name: "Mark done: Call Dana about seat count" }));
  expect(await screen.findByText("Couldn't mark it done. Try again.")).toBeInTheDocument();
  expect(within(overdueList()).getByText("Call Dana about seat count")).toBeInTheDocument();
  expect(screen.getByLabelText("1 overdue")).toBeInTheDocument();
});
