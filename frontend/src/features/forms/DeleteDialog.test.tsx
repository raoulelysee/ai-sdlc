import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "../../test/render";
import { requests } from "../../test/server";
import { DeleteDialog, deleteMessage } from "./DeleteDialog";

test("names the counts, and Cancel sends no DELETE", async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  renderApp(<DeleteDialog kind="organizations" record={{ id: 1, name: "Acme Corp" }} onClose={onClose} />);
  expect(
    await screen.findByText(
      "Delete Acme Corp? Its 2 contacts and 4 deals will be kept with no organization. Its 0 activities will be deleted.",
    ),
  ).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "Cancel" }));
  expect(onClose).toHaveBeenCalled();
  expect(requests.filter((r) => r.method === "DELETE")).toHaveLength(0);
});

test("singular counts and the other record kinds read plainly", () => {
  expect(deleteMessage("organizations", "Cobalt Labs", { contacts: 1, deals: 1, activities: 0 })).toBe(
    "Delete Cobalt Labs? Its 1 contact and 1 deal will be kept with no organization. Its 0 activities will be deleted.",
  );
  expect(deleteMessage("contacts", "Priya Shah", { deals: 2, activities: 0, kept_activities: 1 })).toBe(
    "Delete Priya Shah? Their 2 deals will be kept with no main contact. Their 0 activities will be deleted. 1 activity also linked to a deal will stay with the deal.",
  );
  expect(deleteMessage("deals", "Bravo", { activities: 1, kept_activities: 0 })).toBe(
    "Delete Bravo? Its 1 activity will be deleted.",
  );
});
