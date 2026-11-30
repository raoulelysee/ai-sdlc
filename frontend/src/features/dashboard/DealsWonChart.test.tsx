import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";

/** Recharts reads pageX/pageY, which jsdom does not derive from clientX/clientY. */
function hover(el: HTMLElement, x: number, y: number) {
  for (const type of ["mouseenter", "mousemove"]) {
    const event = new MouseEvent(type, { bubbles: true, clientX: x, clientY: y });
    Object.defineProperty(event, "pageX", { value: x });
    Object.defineProperty(event, "pageY", { value: y });
    act(() => {
      el.dispatchEvent(event);
    });
  }
}

import * as mini from "../../test/miniBook";
import { DealsWonChart } from "./charts";
import { chartPoints } from "./dashboardData";

const WIDTH = 600;

// Recharts throttles with Date.now(); the frozen test date would hold the throttle shut. The chart doesn't use today.
beforeEach(() => vi.useRealTimers());
const points = chartPoints(mini.dashboard.months);

function surface(container: HTMLElement) {
  return container.querySelector(".recharts-wrapper") as HTMLElement;
}

/** The plot area runs from the y axis (28px plus 4px margin) to the right margin; 12 equal bands. */
function bandCentre(index: number) {
  const left = 4 + 28;
  const plot = WIDTH - left - 4;
  return left + (plot / 12) * (index + 0.5);
}

test("R8.3 hovering the Sep 2026 bar shows won, lost and revenue", async () => {
  const { container } = render(<DealsWonChart points={points} width={WIDTH} />);
  hover(surface(container), bandCentre(9), 150);
  await waitFor(() => expect(screen.getByRole("tooltip")).toHaveTextContent("Sep 2026 · 0 won · 1 lost · $0"));

  // Recharts throttles mouse moves, so the next one shows a moment later.
  hover(surface(container), bandCentre(11), 150);
  await waitFor(() =>
    expect(screen.getByRole("tooltip")).toHaveTextContent("Nov 2026 · 1 won · 0 lost · $30,000 · so far"),
  );
});

test("R8.3 the tooltip also opens from the keyboard", () => {
  const { container } = render(<DealsWonChart points={points} width={WIDTH} />);
  const chart = container.querySelector(".recharts-surface") as SVGElement;
  act(() => chart.focus());
  for (let i = 0; i < 9; i++) fireEvent.keyDown(chart, { key: "ArrowRight" });
  expect(screen.getByRole("tooltip")).toHaveTextContent("Sep 2026 · 0 won · 1 lost · $0");
  fireEvent.keyDown(chart, { key: "ArrowRight" });
  fireEvent.keyDown(chart, { key: "ArrowRight" });
  expect(screen.getByRole("tooltip")).toHaveTextContent("Nov 2026 · 1 won · 0 lost · $30,000 · so far");
});

test("ticks are whole numbers only", () => {
  const { container } = render(<DealsWonChart points={points} width={WIDTH} />);
  const ticks = [...container.querySelectorAll(".recharts-yAxis .recharts-cartesian-axis-tick-value")].map(
    (t) => t.textContent,
  );
  expect(ticks.length).toBeGreaterThan(1);
  for (const t of ticks) expect(Number.isInteger(Number(t))).toBe(true);
});
