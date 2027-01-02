import { expect, test } from "vitest";
import { peso, withServiceFee } from "./index";

test.each([
  [3_921_600, "₱39,216"],
  [250_050, "₱2,500.50"],
  [250_005, "₱2,500.05"],
  [103_200_000, "₱1,032,000"],
  [99, "₱0.99"],
  [0, "₱0"],
])("%i centavos is %s", (centavos, text) => {
  expect(peso(centavos)).toBe(text);
});

test.each([
  [1_500_000, 1_548_000],
  [1_234_567, 1_274_073],
  [100_000_000, 103_200_000],
  [0, 0],
])("a renter pays the service fee on top of %i", (rent, total) => {
  expect(withServiceFee(rent, 320)).toBe(total);
});

test("the service fee rounds half a centavo up", () => {
  expect(withServiceFee(100, 50)).toBe(101);
  expect(withServiceFee(99, 50)).toBe(99);
});
