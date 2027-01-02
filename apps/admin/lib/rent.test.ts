import { expect, test } from "vitest";
import { rentFactsOf } from "./rent";

const now = new Date("2027-01-02T00:00:00Z");

test("everything about the rent", () => {
  const terms = {
    rentCentavos: 1_500_000,
    depositMonths: 2,
    advanceMonths: 1,
    availableFrom: "2027-02-01",
    petsAllowed: false,
  };

  expect(rentFactsOf(terms, now)).toEqual([
    { label: "Monthly rent", value: "₱15,000" },
    { label: "Security deposit", value: "2 months" },
    { label: "Advance rent", value: "1 month" },
    { label: "Move in", value: "Available from February 1, 2027" },
    { label: "Pets", value: "Not allowed" },
  ]);
});

test("zero is an answer, an empty field is not", () => {
  const facts = rentFactsOf({ depositMonths: 0, petsAllowed: true }, now);

  expect(facts.map(({ value }) => value)).toEqual([
    null,
    "0 months",
    null,
    null,
    "Allowed",
  ]);
});
