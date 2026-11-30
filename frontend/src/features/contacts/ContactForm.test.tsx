import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as mini from "../../test/miniBook";
import { renderApp } from "../../test/render";
import { requests, writes } from "../../test/server";
import { ContactForm } from "./ContactForm";

const save = () => screen.getByRole("button", { name: "Save" });

test("a new contact needs a name, and starts as a lead", async () => {
  const user = userEvent.setup();
  renderApp(<ContactForm onClose={() => {}} />);
  expect(screen.getByLabelText("Status")).toHaveValue("lead");
  await user.click(save());
  expect(await screen.findByText("Name is required")).toBeInTheDocument();
  expect(writes()).toHaveLength(0);
});

test("saving a new contact sends what was typed", async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  renderApp(<ContactForm onClose={onClose} />);
  await user.type(screen.getByLabelText("Name"), "Lena Park");
  await user.type(screen.getByLabelText("Email"), "lena@example.com");
  await user.selectOptions(screen.getByLabelText("Status"), "customer");
  await user.click(save());
  await vi.waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(requests.find((r) => r.method === "POST")).toMatchObject({
    path: "/api/contacts",
    body: { name: "Lena Park", email: "lena@example.com", status: "customer" },
  });
});

test("editing fills the form from the contact and sends only the change", async () => {
  const user = userEvent.setup();
  renderApp(<ContactForm record={mini.contacts[0]} onClose={() => {}} />);
  expect(screen.getByLabelText("Name")).toHaveValue("Dana Ruiz");
  expect(screen.getByLabelText("Job title")).toHaveValue("Head of Operations");
  await user.clear(screen.getByLabelText("Job title"));
  await user.type(screen.getByLabelText("Job title"), "COO");
  await user.click(save());
  await vi.waitFor(() => expect(writes()).toHaveLength(1));
  expect(requests.find((r) => r.method === "PATCH")).toMatchObject({
    path: "/api/contacts/1",
    body: { job_title: "COO" },
  });
});

test("saving with no change just closes", async () => {
  const user = userEvent.setup();
  const onClose = vi.fn();
  renderApp(<ContactForm record={mini.contacts[0]} onClose={onClose} />);
  await user.click(save());
  await vi.waitFor(() => expect(onClose).toHaveBeenCalled());
  expect(writes()).toHaveLength(0);
});
