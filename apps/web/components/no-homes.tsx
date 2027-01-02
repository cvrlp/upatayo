"use client";

import type { PlaceResponse, PriceStepsResponse } from "@upatayo/api-client";
import { closestBudget, peso } from "@upatayo/shared";
import { mainButton } from "@upatayo/web-ui";
import { NO_FILTERS, type Search, START, toFilters } from "@/lib/search";
import { useSearch } from "./search-provider";

interface NoHomesProps {
  prices: PriceStepsResponse;
  place: PlaceResponse | null;
}

export function NoHomes({ prices, place }: NoHomesProps) {
  const { search, change } = useSearch();
  const { title, text, button, changes } = adviceFor(search, prices, place);

  return (
    <div className="col-span-full max-w-136 py-10">
      <h2 className="mb-2 font-display text-3xl/[1.15] font-bold tracking-[-0.025em] [word-spacing:0.07em]">
        {title}
      </h2>
      <p className="mb-6 text-lg/normal text-quiet">{text}</p>
      {button && (
        <button
          type="button"
          className={mainButton}
          onClick={() => change(changes)}
        >
          {button}
        </button>
      )}
    </div>
  );
}

interface Advice {
  title: string;
  text: string;
  button?: string;
  changes: Partial<Search>;
}

function adviceFor(
  search: Search,
  prices: PriceStepsResponse,
  place: PlaceResponse | null,
): Advice {
  const cheapest = prices.cheapestMonthlyTotalCentavos;
  if (cheapest) {
    return {
      title: "No homes at this budget yet",
      text: `The closest match is ${peso(cheapest)} a month.`,
      button: "Show it",
      changes: { budget: closestBudget(prices) ?? START.budget },
    };
  }

  const filters = toFilters({ ...search, place: null, area: null });
  if (Object.keys(filters).length > 0) {
    return {
      title: "No homes with these filters yet",
      text: "Clear the filters to see more homes.",
      button: "Clear filters",
      changes: NO_FILTERS,
    };
  }
  if (search.area) {
    return {
      title: "No homes in this area yet",
      text: "Look at homes in other places.",
      button: "Show all of the Philippines",
      changes: { area: null },
    };
  }
  if (place) {
    return {
      title: `No homes in ${place.name} yet`,
      text: "Look at homes in other places.",
      button: "Show all of the Philippines",
      changes: { place: null },
    };
  }
  return {
    title: "No homes yet",
    text: "Please come back soon.",
    changes: {},
  };
}
