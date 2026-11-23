import { screen, within } from "@testing-library/react";
import { AppRoutes } from "./routes";
import { renderApp } from "./test/render";

test("at /, the top bar shows the five tabs in order and Dashboard is current", () => {
  renderApp(<AppRoutes />, { route: "/" });
  const nav = screen.getByRole("navigation", { name: "Sections" });
  const tabs = within(nav).getAllByRole("link");
  expect(tabs.map((t) => t.textContent)).toEqual(["Dashboard", "Organizations", "Contacts", "Deals", "Pipeline"]);
  expect(tabs[0]).toHaveAttribute("aria-current", "page");
  expect(tabs[1]).not.toHaveAttribute("aria-current");
});
