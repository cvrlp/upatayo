import { peso } from "./money";

export const BUDGET = { min: 5_000, max: 50_000, step: 500 } as const;

export interface HomesByPrice {
  steps: { monthlyTotalCentavos: number; homes: number }[];
  above: number;
}

export function budgetLabel(pesos: number): string {
  return pesos >= BUDGET.max ? "any budget" : peso(pesos * 100);
}

export function homesWithin(prices: HomesByPrice, pesos: number): number {
  const homes = prices.steps
    .filter((step) => step.monthlyTotalCentavos <= pesos * 100)
    .reduce((total, step) => total + step.homes, 0);
  return pesos >= BUDGET.max ? homes + prices.above : homes;
}

export function closestBudget(prices: {
  cheapestMonthlyTotalCentavos?: number | null;
}): number | null {
  const cheapest = prices.cheapestMonthlyTotalCentavos;
  if (cheapest == null) return null;

  const pesos = Math.ceil(cheapest / (BUDGET.step * 100)) * BUDGET.step;
  return Math.min(Math.max(pesos, BUDGET.min), BUDGET.max);
}
