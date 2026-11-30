import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DealForm } from "../../features/deals/DealForm";
import { renderApp } from "../../test/render";

async function openPicker(user: ReturnType<typeof userEvent.setup>, label: string) {
  await user.click(screen.getByLabelText(label));
  return screen.findByRole("combobox", { name: /^Search/ });
}

test("R5.3 the organization picker searches, and arrow keys and Enter choose", async () => {
  const user = userEvent.setup();
  renderApp(<DealForm onClose={() => {}} />);

  let search = await openPicker(user, "Organization");
  const list = screen.getByRole("listbox", { name: "organizations" });
  await within(list).findByText("Acme Corp");

  await user.type(search, "BLU");
  expect(
    within(list)
      .getAllByRole("option")
      .map((o) => o.textContent),
  ).toEqual(["Bluefin Travel · Hospitality"]);
  await user.keyboard("{Enter}");
  expect(screen.queryByRole("listbox")).toBeNull();
  expect(screen.getByLabelText("Organization")).toHaveTextContent("Bluefin Travel");

  search = await openPicker(user, "Organization");
  await user.type(search, "xyz");
  expect(screen.getByText('No organizations match "xyz"')).toBeInTheDocument();
  await user.keyboard("{Escape}");

  search = await openPicker(user, "Organization");
  await user.keyboard("{ArrowDown}{Enter}");
  expect(screen.getByLabelText("Organization")).toHaveTextContent("Bluefin Travel");
});

test("R5.3 the contact picker works the same way", async () => {
  const user = userEvent.setup();
  renderApp(<DealForm onClose={() => {}} />);
  const search = await openPicker(user, "Main contact");
  const list = screen.getByRole("listbox", { name: "contacts" });
  await within(list).findByText("Dana Ruiz");
  await user.type(search, "pri");
  expect(
    within(list)
      .getAllByRole("option")
      .map((o) => o.textContent),
  ).toEqual(["Priya Shah · Bluefin Travel"]);
  await user.keyboard("{Enter}");
  expect(screen.getByLabelText("Main contact")).toHaveTextContent("Priya Shah");
});
