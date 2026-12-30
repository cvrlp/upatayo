import { expect, test } from "vitest";
import { safeReturnTo } from "./return-to";

test.each([
  ["/account", "/account"],
  ["/account?tab=1", "/account?tab=1"],
  ["https://evil.example", "/"],
  ["//evil.example", "/"],
  ["/\\evil.example", "/"],
  ["/\t/evil.example", "/"],
  ["/.//evil.example", "/"],
  ["javascript:alert(1)", "/"],
  ["", "/"],
  [null, "/"],
])("safeReturnTo(%j) is %s", (input, expected) => {
  expect(safeReturnTo(input)).toBe(expected);
});
