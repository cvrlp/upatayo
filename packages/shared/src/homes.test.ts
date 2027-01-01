import { expect, test } from "vitest";
import { bedroomsLabel, homeSummary } from "./index";

test.each([
  [0, "Studio"],
  [1, "1 bedroom"],
  [3, "3 bedrooms"],
])("%i bedrooms is %s", (bedrooms, label) => {
  expect(bedroomsLabel(bedrooms)).toBe(label);
});

test.each([
  ["FURNISHED", "1 bedroom, 52 sqm, furnished"],
  ["SEMI_FURNISHED", "1 bedroom, 52 sqm, semi-furnished"],
  ["UNFURNISHED", "1 bedroom, 52 sqm"],
] as const)("the summary of a home that is %s", (furnishing, summary) => {
  const home = { bedrooms: 1, floorAreaSqm: 52, furnishing };

  expect(homeSummary(home)).toBe(summary);
});
