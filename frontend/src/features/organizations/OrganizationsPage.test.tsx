import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { renderApp } from "../../test/render";
import { requests, server } from "../../test/server";
import { OrganizationsPage } from "./OrganizationsPage";

const rowNames = () =>
  within(screen.getByRole("table", { name: "Organizations" }))
    .getAllByRole("row")
    .slice(1)
    .map((r) => within(r).getAllByRole("cell")[0].textContent);

test("lists the organizations, and the search narrows them", async () => {
  const user = userEvent.setup();
  renderApp(<OrganizationsPage />);
  await screen.findByRole("table", { name: "Organizations" });
  expect(rowNames()).toEqual(["Acme Corp", "Bluefin Travel", "Cobalt Labs"]);

  await user.type(screen.getByRole("searchbox", { name: "Search organizations" }), "blue");
  expect(rowNames()).toEqual(["Bluefin Travel"]);
});

test("New organization saves what was typed", async () => {
  const user = userEvent.setup();
  renderApp(<OrganizationsPage />);
  await user.click(screen.getByRole("button", { name: "New organization" }));
  await user.type(await screen.findByLabelText("Name"), "Delta Co");
  await user.type(screen.getByLabelText("Industry"), "Retail");
  await user.click(screen.getByRole("button", { name: "Save" }));
  expect(await screen.findByText("Delta Co saved")).toBeInTheDocument();
  expect(requests.find((r) => r.method === "POST")).toMatchObject({
    path: "/api/organizations",
    body: { name: "Delta Co", industry: "Retail" },
  });
});

test("editing a row opens the form with its values", async () => {
  const user = userEvent.setup();
  renderApp(<OrganizationsPage />);
  await user.click(await screen.findByRole("button", { name: "Edit Acme Corp" }));
  expect(await screen.findByLabelText("Name")).toHaveValue("Acme Corp");
  expect(screen.getByLabelText("Website")).toHaveValue("acme.com");
});

test("says so when the organizations can't be loaded", async () => {
  server.use(http.get("/api/organizations", () => new HttpResponse(null, { status: 500 })));
  renderApp(<OrganizationsPage />);
  expect(await screen.findByRole("alert")).toHaveTextContent("Couldn't load organizations");
});
