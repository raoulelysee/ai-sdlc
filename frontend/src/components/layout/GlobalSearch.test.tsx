import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderApp } from "../../test/render";
import { GlobalSearch } from "./GlobalSearch";

const box = () => screen.getByRole("combobox");

test("finds records of every kind by name", async () => {
  const user = userEvent.setup();
  renderApp(<GlobalSearch />);
  await user.type(box(), "a");
  expect(await screen.findByRole("option", { name: /^Acme Corp\s*Manufacturing/ })).toBeInTheDocument();
  expect(screen.getByRole("option", { name: /^Dana Ruiz/ })).toBeInTheDocument();
  expect(screen.getByRole("option", { name: /^Alpha/ })).toBeInTheDocument();
});

test("says so when nothing matches", async () => {
  const user = userEvent.setup();
  renderApp(<GlobalSearch />);
  await user.type(box(), "zzz");
  expect(await screen.findByText(/Nothing matches "zzz"/)).toBeInTheDocument();
});

test("arrow keys move and Enter opens the record, clearing the box", async () => {
  const user = userEvent.setup();
  renderApp(<GlobalSearch />);
  await user.type(box(), "bluefin");
  await screen.findByRole("option", { name: /Bluefin Travel/ });
  await user.keyboard("{ArrowDown}{ArrowUp}{Enter}");
  expect(box()).toHaveValue("");
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
});

test("clicking a result opens it", async () => {
  const user = userEvent.setup();
  renderApp(<GlobalSearch />);
  await user.type(box(), "priya");
  await user.click(await screen.findByRole("option", { name: /Priya Shah/ }));
  expect(box()).toHaveValue("");
});

test("Escape closes the results", async () => {
  const user = userEvent.setup();
  renderApp(<GlobalSearch />);
  await user.type(box(), "acme");
  await screen.findByRole("listbox");
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
});
