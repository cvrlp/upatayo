import { expect, test } from "vitest";
import { adviceFor, FIRST_SEARCH, toFilters, toQuery } from "./search";

const noPrices = { cheapestMonthlyTotalCentavos: null };
const makati = { name: "Makati" };

test("the search becomes a question for the backend", () => {
  const search = {
    place: "1380300000",
    area: null,
    budget: 30_000,
    bedrooms: 1,
    pets: true,
    furnished: true,
    minFloorArea: 40,
    availableBy: "2027-02-01",
  };

  expect(toQuery(search)).toEqual({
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
  expect(toQuery({ ...FIRST_SEARCH, budget: 50_000 })).toEqual({});
});

test("the budget is not one of the filters", () => {
  expect(toFilters({ ...FIRST_SEARCH, budget: 30_000, bedrooms: 0 })).toEqual({
    bedrooms: 0,
  });
});

test("the closest price comes first when the budget is too low", () => {
  const prices = { cheapestMonthlyTotalCentavos: 1_857_600 };

  expect(adviceFor({ ...FIRST_SEARCH, pets: true }, prices, makati)).toEqual({
    title: "No homes at this budget yet",
    text: "The closest match is ₱18,576 a month.",
    button: "Show it",
    changes: { budget: 19_000 },
  });
});

test("filters are cleared before the place is changed", () => {
  const search = { ...FIRST_SEARCH, place: "1380300000", pets: true };
  const { button, changes } = adviceFor(search, noPrices, makati);

  expect(button).toBe("Clear filters");
  expect({ ...search, ...changes }).toEqual({
    ...FIRST_SEARCH,
    place: "1380300000",
  });
});

test("a place without homes leads to the whole country", () => {
  const search = { ...FIRST_SEARCH, place: "1380300000" };

  expect(adviceFor(search, noPrices, makati)).toMatchObject({
    title: "No homes in Makati yet",
    changes: { place: null },
  });
});

test("an area on the map without homes leads to the whole country", () => {
  const area = { west: 120.9, south: 14.3, east: 121.1, north: 14.8 };

  expect(adviceFor({ ...FIRST_SEARCH, area }, noPrices, null)).toMatchObject({
    title: "No homes in this area yet",
    changes: { area: null },
  });
});

test("there is nothing to press when there are no homes at all", () => {
  const advice = adviceFor(FIRST_SEARCH, noPrices, null);

  expect(advice.title).toBe("No homes yet");
  expect(advice.button).toBeUndefined();
});
