import { expectedRevenue } from "./stages";

test("expected revenue is worked out in cents, half a cent up, as the backend does", () => {
  // 0.29 × 50 is 14.499999… in floating point; in cents it is exactly 14.5, so 15 cents.
  expect(expectedRevenue(0.29, 50)).toBe(0.15);
  expect(expectedRevenue(0.01, 50)).toBe(0.01);
  expect(expectedRevenue(0.03, 25)).toBe(0.01);
  expect(expectedRevenue(40000, 50)).toBe(20000);
  expect(expectedRevenue(1234.5, 33)).toBe(407.39);
});
