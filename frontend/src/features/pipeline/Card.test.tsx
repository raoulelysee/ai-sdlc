import { render, screen } from "@testing-library/react";
import * as mini from "../../test/miniBook";
import { CardBody, cardClass } from "./Card";

const charlie = mini.deals[2];
const bravo = mini.deals[1];

test("value first with the probability on the same line, then the name, the people and the date", () => {
  const { container } = render(<CardBody deal={charlie} today={mini.TODAY} />);
  const parts = [...container.children].map((el) => el.textContent);
  expect(parts).toEqual(["$40,00050%", "Charlie", "Bluefin Travel · Priya Shah", "30 Nov 2026"]);
  expect(container.querySelector(".vrow .val")).toHaveTextContent("$40,000");
  expect(container.querySelector(".vrow .pr")).toHaveTextContent("50%");
  expect(cardClass(charlie, mini.TODAY)).toBe("card");
});

test("a late card has the tint, the Late tag and the alert date", () => {
  render(<CardBody deal={bravo} today={mini.TODAY} />);
  expect(cardClass(bravo, mini.TODAY)).toBe("card late");
  expect(screen.getByText("Late")).toHaveClass("tag-late");
  expect(screen.getByText("10 Nov 2026")).toHaveClass("late-date");
});

test("no main contact or organization reads plainly", () => {
  const { container } = render(<CardBody deal={{ ...mini.deals[3], organization_name: null }} today={mini.TODAY} />);
  expect(container.querySelector(".o")).toHaveTextContent(/^No organization$/);
});
