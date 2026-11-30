import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { http, HttpResponse } from "msw";
import { renderApp } from "../../test/render";
import { requests, server, writes } from "../../test/server";
import { DealForm } from "./DealForm";

const save = () => screen.getByRole("button", { name: "Save" });

test("blocks bad input: errors under their fields and no request sent", async () => {
  const user = userEvent.setup();
  renderApp(<DealForm onClose={() => {}} />);
  await user.click(save());

  const name = screen.getByLabelText("Name");
  expect(await screen.findByText("Name is required")).toBeInTheDocument();
  expect(screen.getByText("Choose an organization")).toBeInTheDocument();
  expect(name).toHaveAttribute("aria-invalid", "true");
  expect(name.getAttribute("aria-describedby")).toBe("field-name-error");
  expect(writes()).toHaveLength(0);
});

test("checks a field as you leave it", async () => {
  const user = userEvent.setup();
  renderApp(<DealForm onClose={() => {}} />);
  await user.type(screen.getByLabelText("Value, USD"), "-5");
  await user.tab();
  expect(await screen.findByText("Value must be 0 or more")).toBeInTheDocument();
});

test("server errors show under their field", async () => {
  server.use(
    http.post("/api/deals", () => HttpResponse.json({ value: "Value is too large for this deal" }, { status: 422 })),
  );
  const user = userEvent.setup();
  renderApp(<DealForm initial={{ organization_id: 1 }} onClose={() => {}} />);
  await user.type(screen.getByLabelText("Name"), "Kilo");
  await user.type(screen.getByLabelText("Value, USD"), "5000");
  await user.click(save());
  expect(await screen.findByText("Value is too large for this deal")).toBeInTheDocument();
  expect(screen.getByLabelText("Value, USD")).toHaveAttribute("aria-invalid", "true");
});

test("choosing a stage fills its probability until the user types one", async () => {
  const user = userEvent.setup();
  renderApp(<DealForm onClose={() => {}} />);
  const stage = screen.getByLabelText("Stage");
  const probability = screen.getByLabelText("Probability, %");
  expect(probability).toHaveValue("10");

  await user.selectOptions(stage, "negotiation");
  expect(probability).toHaveValue("75");

  await user.clear(probability);
  await user.type(probability, "60");
  await user.selectOptions(stage, "proposal");
  expect(probability).toHaveValue("60");
});

test("editing sends only the changed fields", async () => {
  const user = userEvent.setup();
  const charlie = (await import("../../test/miniBook")).deals[2];
  renderApp(<DealForm record={charlie} onClose={() => {}} />);
  await user.clear(screen.getByLabelText("Value, USD"));
  await user.type(screen.getByLabelText("Value, USD"), "45000");
  await user.click(save());
  await vi.waitFor(() => expect(writes()).toHaveLength(1));
  expect(requests.find((r) => r.method === "PATCH")).toEqual({
    method: "PATCH",
    path: "/api/deals/3",
    body: { value: 45000 },
  });
});
