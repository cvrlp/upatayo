import { expect, test } from "vitest";
import { moveInLabel } from "./moving";

test.each([
  ["2027-01-02", "Available now"],
  ["2026-12-01", "Available now"],
  ["2027-01-03", "Available from January 3, 2027"],
])("a home free from %s", (availableFrom, label) => {
  const noonInManila = new Date("2027-01-02T12:00:00+08:00");

  expect(moveInLabel(availableFrom, noonInManila)).toBe(label);
});

test("the day changes at midnight in Manila", () => {
  const justAfterMidnight = new Date("2027-01-03T00:01:00+08:00");

  expect(moveInLabel("2027-01-03", justAfterMidnight)).toBe("Available now");
});
