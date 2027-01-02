import { expect, test } from "vitest";
import { beforeMovingIn, moveInLabel } from "./moving";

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

test("what a tenant pays before moving in", () => {
  const home = { rentCentavos: 2_000_000, depositMonths: 2, advanceMonths: 1 };
  const text = beforeMovingIn(home);

  expect(text).toContain("a deposit of ₱40,000, which is 2 months of rent");
  expect(text).toContain("1 month of rent in advance: ₱20,000");
});

test("a home without deposit and advance says so", () => {
  const home = { rentCentavos: 2_000_000, depositMonths: 0, advanceMonths: 0 };

  expect(beforeMovingIn(home)).toBe(
    "You pay no deposit.\nYou pay no rent in advance.",
  );
});
