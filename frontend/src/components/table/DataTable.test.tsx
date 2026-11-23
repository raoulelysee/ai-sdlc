import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import type { Organization } from "../../api/types";
import { OrganizationsTable } from "../../features/organizations/OrganizationsTable";
import * as mini from "../../test/miniBook";
import { renderApp } from "../../test/render";

const rowNames = () =>
  within(screen.getByRole("table", { name: "Organizations" }))
    .getAllByRole("row")
    .slice(1)
    .map((r) => within(r).queryAllByRole("cell")[0]?.textContent ?? "");

function Harness({ data }: { data: Organization[] }) {
  // The page owns the search text; the test drives it through a plain input.
  const [search, setSearch] = useState("");
  return (
    <>
      <input aria-label="search" value={search} onChange={(e) => setSearch(e.target.value)} />
      <OrganizationsTable data={data} search={search} />
    </>
  );
}

describe("DataTable", () => {
  test("search: case-insensitive, also matches industry and website, plain empty message", async () => {
    const user = userEvent.setup();
    renderApp(<Harness data={mini.organizations} />);
    const box = screen.getByLabelText("search");

    await user.type(box, "blu");
    expect(rowNames()).toEqual(["Bluefin Travel"]);

    await user.clear(box);
    await user.type(box, "BLU");
    expect(rowNames()).toEqual(["Bluefin Travel"]);

    await user.clear(box);
    await user.type(box, "software");
    expect(rowNames()).toEqual(["Cobalt Labs"]);

    await user.clear(box);
    await user.type(box, "acme.com");
    expect(rowNames()).toEqual(["Acme Corp"]);

    await user.clear(box);
    await user.type(box, "xyz");
    expect(screen.getByText('No organizations match "xyz"')).toBeInTheDocument();
  });

  test("sort: A→Z, Z→A, then back to the original order; money sorts by number; aria-sort follows", async () => {
    const user = userEvent.setup();
    const data: Organization[] = [
      { ...mini.organizations[1], id: 11, name: "Bluefin Travel", open_value: 48500 },
      { ...mini.organizations[0], id: 12, name: "acme corp", open_value: 9500 },
      { ...mini.organizations[2], id: 13, name: "Cobalt Labs", open_value: 120000 },
    ];
    renderApp(<Harness data={data} />);
    const nameHeader = screen.getByRole("columnheader", { name: /Name/ });
    const nameButton = within(nameHeader).getByRole("button");

    expect(nameHeader).toHaveAttribute("aria-sort", "none");
    await user.click(nameButton);
    expect(rowNames()).toEqual(["acme corp", "Bluefin Travel", "Cobalt Labs"]);
    expect(nameHeader).toHaveAttribute("aria-sort", "ascending");
    await user.click(nameButton);
    expect(rowNames()).toEqual(["Cobalt Labs", "Bluefin Travel", "acme corp"]);
    expect(nameHeader).toHaveAttribute("aria-sort", "descending");
    await user.click(nameButton);
    expect(rowNames()).toEqual(["Bluefin Travel", "acme corp", "Cobalt Labs"]);
    expect(nameHeader).toHaveAttribute("aria-sort", "none");

    const moneyHeader = screen.getByRole("columnheader", { name: /Open pipeline/ });
    await user.click(within(moneyHeader).getByRole("button"));
    expect(rowNames()).toEqual(["acme corp", "Bluefin Travel", "Cobalt Labs"]); // $9,500, $48,500, $120,000
    expect(moneyHeader).toHaveAttribute("aria-sort", "ascending");
  });
});
