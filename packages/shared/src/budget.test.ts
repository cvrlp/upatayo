import { expect, test } from "vitest";
import { BUDGET, budgetLabel, closestBudget, homesWithin } from "./index";

const prices = {
  steps: [
    { monthlyTotalCentavos: 500_000, homes: 2 },
    { monthlyTotalCentavos: 2_500_000, homes: 3 },
    { monthlyTotalCentavos: 5_000_000, homes: 1 },
  ],
  above: 4,
};

test.each([
  [5_000, "₱5,000"],
  [25_000, "₱25,000"],
  [49_500, "₱49,500"],
  [50_000, "any budget"],
])("a budget of %i is called %s", (pesos, label) => {
  expect(budgetLabel(pesos)).toBe(label);
});

test.each([
  [BUDGET.min, 2],
  [24_500, 2],
  [25_000, 5],
  [49_500, 5],
  [BUDGET.max, 10],
])("a budget of %i finds %i homes", (pesos, homes) => {
  expect(homesWithin(prices, pesos)).toBe(homes);
});

test.each([
  ["there are no homes", undefined, null],
  ["it is exactly on a step", 1_650_000, 16_500],
  ["it is one centavo above a step", 1_650_001, 17_000],
  ["it is below the slider", 309_600, 5_000],
  ["it is above the slider", 6_708_000, 50_000],
])("the closest budget when %s", (_, cheapest, budget) => {
  const found = closestBudget({ cheapestMonthlyTotalCentavos: cheapest });

  expect(found).toBe(budget);
});
