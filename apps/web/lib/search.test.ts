import { expect, test } from "vitest";
import { addressOf, readSearch, START, toQuery } from "./search";

const everything = {
  place: "1380300000",
  area: null,
  budget: 30_000,
  bedrooms: 1,
  pets: true,
  furnished: true,
  minFloorArea: 40,
  availableBy: "2027-02-01",
  pages: 2,
};

test("the whole search is in the address", () => {
  const address = addressOf(everything);
  const { searchParams } = new URL(address, "http://localhost:3000");

  expect(readSearch(Object.fromEntries(searchParams))).toEqual(everything);
});

test("the address is short and easy to read", () => {
  const search = { ...START, place: "1380300000", bedrooms: 0, pets: true };

  expect(addressOf(search)).toBe(
    "/?place=1380300000&budget=25000&bedrooms=0&pets=1",
  );
});

test.each([
  ["nothing", {}],
  ["text in place of numbers", { budget: "a lot", bedrooms: "many" }],
  ["a place that is not a code", { place: "makati" }],
  ["a date that does not exist", { moveIn: "2027-02-31" }],
  ["empty values", { place: "", budget: "", moveIn: "", size: "" }],
  ["no size and no pages", { size: "0", pages: "0" }],
])("an address with %s starts a new search", (_, params) => {
  expect(readSearch(params)).toEqual(START);
});

test.each([
  ["25250", 25_500],
  ["100", 5_000],
  ["900000", 50_000],
])("a budget of %s becomes %i", (budget, pesos) => {
  expect(readSearch({ budget }).budget).toBe(pesos);
});

test("an area on the map takes the place of a city", () => {
  const area = { west: 120.9, south: 14.35, east: 121.123456, north: 14.8 };
  const address = addressOf({ ...START, area }, "/map");

  expect(address).toBe("/map?budget=25000&area=120.9_14.35_121.12346_14.8");
  expect(
    readSearch({ place: "1380300000", area: "120.9_14.35_121.2_14.8" }),
  ).toEqual({ ...START, area: { ...area, east: 121.2 } });
});

test.each([
  "",
  "here",
  "121_14_122",
  "121_14_122_15_16",
  "122_14_121_15",
  "121_14_121_15",
  "121_14_181_15",
  "121_14_x_15",
])("the area %j is ignored", (area) => {
  expect(readSearch({ area })).toEqual(START);
});

test("a value that appears twice counts once", () => {
  expect(readSearch({ bedrooms: ["1", "2"] }).bedrooms).toBe(1);
});

test("the search becomes a question for the backend", () => {
  expect(toQuery(everything)).toEqual({
    place: "1380300000",
    maxMonthlyTotalCentavos: 3_000_000,
    bedrooms: 1,
    pets: true,
    furnished: true,
    minFloorArea: 40,
    availableBy: "2027-02-01",
  });
});

test("the right end of the slider means any budget", () => {
  expect(toQuery({ ...START, budget: 50_000 })).toEqual({});
});
