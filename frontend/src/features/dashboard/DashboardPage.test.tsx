import { screen } from "@testing-library/react";
import { renderApp } from "../../test/render";
import { requests } from "../../test/server";
import { DashboardPage } from "./DashboardPage";

const dashboardRequest = () => requests.find((r) => r.path.startsWith("/api/dashboard"))?.path;

// Runs in America/Toronto and Pacific/Auckland (vite.config.ts). Concern 8: "today" is the browser's local date.
describe(`the dashboard asks for the local date in ${process.env.TZ}`, () => {
  test("at 23:30 on the 18th (already the 19th in UTC west of Greenwich)", async () => {
    vi.setSystemTime(new Date(2026, 10, 18, 23, 30));
    renderApp(<DashboardPage />);
    expect(await screen.findByText("Wednesday 18 November 2026")).toBeInTheDocument();
    await vi.waitFor(() => expect(dashboardRequest()).toBe("/api/dashboard?today=2026-11-18"));
  });

  test("at 00:30 on the 18th (still the 17th in UTC east of Greenwich)", async () => {
    vi.setSystemTime(new Date(2026, 10, 18, 0, 30));
    renderApp(<DashboardPage />);
    await vi.waitFor(() => expect(dashboardRequest()).toBe("/api/dashboard?today=2026-11-18"));
    expect(await screen.findByText("November so far")).toBeInTheDocument();
  });
});
