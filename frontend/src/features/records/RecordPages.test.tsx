import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppRoutes } from "../../routes";
import { renderApp } from "../../test/render";
import { requests } from "../../test/server";

const open = (route: string) => renderApp(<AppRoutes />, { route });
const main = () => within(screen.getByRole("main"));

test("a contact page shows details, deals and the timeline, with the organization linked", async () => {
  open("/contacts/1");
  expect(await main().findByRole("heading", { name: "Dana Ruiz" })).toBeInTheDocument();
  expect(main().getByRole("link", { name: "Acme Corp" })).toHaveAttribute("href", "/organizations/1");
  expect(main().getByRole("link", { name: "dana@acme.com" })).toHaveAttribute("href", "mailto:dana@acme.com");
  expect(main().getByText("Head of Operations")).toBeInTheDocument();
  expect(within(main().getByRole("list", { name: "Deals" })).getAllByRole("listitem")).toHaveLength(3);
  expect(main().getByText("Call Dana about seat count")).toBeInTheDocument();
});

test("a contact with no organization or deals says so plainly", async () => {
  open("/contacts/4");
  expect(await main().findByRole("heading", { name: "Sam Okoro" })).toBeInTheDocument();
  expect(main().getByText("No organization")).toBeInTheDocument();
  expect(main().getByText("No deals yet")).toBeInTheDocument();
});

test("a contact page opens its edit form, and deleting returns to the contacts list", async () => {
  const user = userEvent.setup();
  open("/contacts/1");
  await user.click(await main().findByRole("button", { name: "Edit Dana Ruiz" }));
  expect(await screen.findByLabelText("Name")).toHaveValue("Dana Ruiz");
  await user.click(screen.getByRole("button", { name: "Cancel" }));

  await user.click(main().getByRole("button", { name: "Delete Dana Ruiz" }));
  await user.click(await screen.findByRole("button", { name: "Delete" }));
  expect(await screen.findByRole("heading", { name: "Contacts" })).toBeInTheDocument();
  expect(requests).toContainEqual(expect.objectContaining({ method: "DELETE", path: "/api/contacts/1" }));
});

test("an unknown record says it doesn't exist", async () => {
  open("/deals/999");
  expect(await screen.findByText(/This deal doesn't exist any more/)).toBeInTheDocument();
});

test("an organization page lists its contacts and deals, and can start a new contact", async () => {
  const user = userEvent.setup();
  open("/organizations/1");
  expect(await main().findByRole("heading", { name: "Acme Corp" })).toBeInTheDocument();
  expect(within(main().getByRole("list", { name: "Contacts" })).getAllByRole("listitem")).toHaveLength(2);
  expect(main().getByText("Manufacturing")).toBeInTheDocument();

  await user.click(main().getByRole("button", { name: "New contact" }));
  expect(await screen.findByRole("heading", { name: "New contact" })).toBeInTheDocument();
});

test("a deal page shows its links and flags a late deal", async () => {
  open("/deals/2");
  expect(await main().findByRole("heading", { name: "Bravo" })).toBeInTheDocument();
  expect(main().getByText("Late")).toBeInTheDocument();
  expect(main().getByRole("link", { name: "Acme Corp" })).toHaveAttribute("href", "/organizations/1");
  expect(main().getByRole("link", { name: "Dana Ruiz" })).toHaveAttribute("href", "/contacts/1");
  expect(main().getByText("Sent Bravo revised quote")).toBeInTheDocument();
});

test("a deal page opens the activity form for that deal", async () => {
  const user = userEvent.setup();
  open("/deals/3");
  await user.click(await main().findByRole("button", { name: "Log activity" }));
  expect(await screen.findByLabelText("Description")).toBeInTheDocument();
});
