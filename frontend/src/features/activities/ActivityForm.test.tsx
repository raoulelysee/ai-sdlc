import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "../../test/render";
import { requests, writes } from "../../test/server";
import { ActivityForm } from "./ActivityForm";

const save = () => screen.getByRole("button", { name: "Save" });

test("description is required and nothing is sent without it", async () => {
  const user = userEvent.setup();
  renderApp(<ActivityForm links={{ contact_id: 1 }} onClose={() => {}} />);
  await user.click(save());
  expect(await screen.findByText("Description is required")).toBeInTheDocument();
  expect(writes()).toHaveLength(0);
});

test("When defaults to now; the follow-up date is optional; types are Note, Call and Email only", async () => {
  const user = userEvent.setup();
  renderApp(<ActivityForm links={{ contact_id: 1 }} onClose={() => {}} />);
  expect(screen.getByLabelText("When")).toHaveValue("2026-11-18T10:00");
  expect(screen.getByLabelText("Follow-up date (optional)")).toHaveValue("");
  const types = within(screen.getByLabelText("Type"))
    .getAllByRole("option")
    .map((o) => o.textContent);
  expect(types).toEqual(["Note", "Call", "Email"]);

  await user.selectOptions(screen.getByLabelText("Type"), "call");
  await user.type(screen.getByLabelText("Description"), "Call about renewal");
  await user.click(save());
  await vi.waitFor(() => expect(writes()).toHaveLength(1));
  expect(requests.find((r) => r.method === "POST")?.body).toEqual({
    type: "call",
    description: "Call about renewal",
    occurred_at: "2026-11-18T10:00",
    follow_up_date: null,
    contact_id: 1,
  });
});
