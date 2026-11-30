import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as mini from "../../test/miniBook";
import { renderApp } from "../../test/render";
import { requests } from "../../test/server";
import { Timeline } from "./Timeline";

const item = (text: RegExp) => screen.getByRole("listitem", { name: text });

test("stage changes have no edit or delete; open follow-ups show Mark done", async () => {
  const user = userEvent.setup();
  renderApp(<Timeline activities={mini.activities} />);

  const items = within(screen.getByRole("list", { name: "Timeline" })).getAllByRole("listitem");
  expect(items[0]).toHaveAccessibleName(/Call Tom about the security review/); // newest first

  const stageChange = item(/Stage change: Moved from Negotiation to Won/);
  expect(within(stageChange).queryAllByRole("button")).toHaveLength(0);

  const f1 = item(/Call Dana about seat count/);
  expect(within(f1).getByRole("button", { name: /Edit/ })).toBeInTheDocument();
  expect(within(f1).getByRole("button", { name: /Delete/ })).toBeInTheDocument();
  expect(within(f1).getByText(/1 day late/)).toBeInTheDocument();
  await user.click(within(f1).getByRole("button", { name: "Mark done" }));
  await vi.waitFor(() =>
    expect(requests.find((r) => r.method === "PATCH")).toEqual({
      method: "PATCH",
      path: "/api/activities/1",
      body: { done: true },
    }),
  );

  const f5 = item(/Sent Bravo revised quote/); // done follow-up
  expect(within(f5).queryByRole("button", { name: "Mark done" })).toBeNull();
  expect(within(f5).getByText("Done")).toBeInTheDocument();

  const n1 = item(/Met Sam at the trade fair/); // no follow-up
  expect(within(n1).queryByRole("button", { name: "Mark done" })).toBeNull();
});
