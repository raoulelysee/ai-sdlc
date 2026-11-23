import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import * as mini from "../../test/miniBook";
import { renderApp } from "../../test/render";
import { ContactsTable } from "./ContactsPage";

function Harness() {
  const [search, setSearch] = useState("");
  return (
    <>
      <input aria-label="search" value={search} onChange={(e) => setSearch(e.target.value)} />
      <ContactsTable data={mini.contacts} search={search} />
    </>
  );
}

const chip = (name: RegExp) => screen.getByRole("button", { name });
const names = () =>
  within(screen.getByRole("table", { name: "Contacts" }))
    .getAllByRole("row")
    .slice(1)
    .map((r) => within(r).getAllByRole("cell")[0].textContent);

test("R4.4 status chips with counts; Lead shows Priya and Sam; counts stay while searching", async () => {
  const user = userEvent.setup();
  renderApp(<Harness />);
  expect(chip(/^All/)).toHaveTextContent("All 4");
  expect(chip(/^Lead/)).toHaveTextContent("Lead 2");
  expect(chip(/^Qualified/)).toHaveTextContent("Qualified 1");
  expect(chip(/^Customer/)).toHaveTextContent("Customer 1");

  await user.click(chip(/^Lead/));
  expect(chip(/^Lead/)).toHaveAttribute("aria-pressed", "true");
  expect(names()).toEqual(["Priya Shah", "Sam Okoro"]);

  await user.type(screen.getByLabelText("search"), "sam");
  expect(names()).toEqual(["Sam Okoro"]);
  expect(chip(/^All/)).toHaveTextContent("All 4");
  expect(chip(/^Lead/)).toHaveTextContent("Lead 2");
});
