import { expect, test } from "vitest";
import { peso } from "./index";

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
