import type { HomeTerms } from "@upatayo/api-client";
import { monthsLabel, moveInLabel, peso } from "@upatayo/shared";
import type { Fact } from "./changes";

export function rentFactsOf(terms: HomeTerms, now: Date): Fact[] {
  return [
    fact("Monthly rent", terms.rentCentavos, peso),
    fact("Security deposit", terms.depositMonths, monthsLabel),
    fact("Advance rent", terms.advanceMonths, monthsLabel),
    fact("Move in", terms.availableFrom, (day) => moveInLabel(day, now)),
    fact("Pets", terms.petsAllowed, (allowed) =>
      allowed ? "Allowed" : "Not allowed",
    ),
  ];
}

function fact<T>(
  label: string,
  value: T | null | undefined,
  textOf: (value: T) => string,
): Fact {
  const isEmpty = value === null || value === undefined;
  return { label, value: isEmpty ? null : textOf(value) };
}
