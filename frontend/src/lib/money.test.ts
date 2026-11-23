import { formatMoney, shortMoney } from "./money";

describe("formatMoney, values in tables", () => {
  it.each([
    [48500, "$48,500"],
    [0, "$0"],
    [1234.5, "$1,234.50"],
  ])("%s -> %s", (value, expected) => {
    expect(formatMoney(value)).toBe(expected);
  });
});

describe("shortMoney, axes and headline figures", () => {
  it.each([
    [1240000, "$1.2M"],
    [86500, "$86.5k"],
    [50000, "$50k"],
    [999, "$999"],
  ])("%s -> %s", (value, expected) => {
    expect(shortMoney(value)).toBe(expected);
  });
});
