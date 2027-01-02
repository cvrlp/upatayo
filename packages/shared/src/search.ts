import { BUDGET, closestBudget } from "./budget";
import { bedroomsLabel } from "./homes";
import { peso } from "./money";

export interface Area {
  west: number;
  south: number;
  east: number;
  north: number;
}

export interface Search {
  place: string | null;
  area: Area | null;
  budget: number;
  bedrooms: number | null;
  pets: boolean;
  furnished: boolean;
  minFloorArea: number | null;
  availableBy: string | null;
}

export interface Advice {
  title: string;
  text: string;
  button?: string;
  changes: Partial<Search>;
}

export const MOST_PAGES = 20;

export const NO_FILTERS = {
  bedrooms: null,
  pets: false,
  furnished: false,
  minFloorArea: null,
  availableBy: null,
} satisfies Partial<Search>;

export const FIRST_SEARCH: Search = {
  ...NO_FILTERS,
  place: null,
  area: null,
  budget: 25_000,
};

export const sizeChoices = [
  { label: "Any size", bedrooms: null },
  { label: bedroomsLabel(0), bedrooms: 0 },
  { label: bedroomsLabel(1), bedrooms: 1 },
  { label: "2 or more", bedrooms: 2 },
];

export function toFilters(search: Search) {
  return {
    ...(search.place && { place: search.place }),
    ...search.area,
    ...(search.bedrooms !== null && { bedrooms: search.bedrooms }),
    ...(search.pets && { pets: true }),
    ...(search.furnished && { furnished: true }),
    ...(search.minFloorArea && { minFloorArea: search.minFloorArea }),
    ...(search.availableBy && { availableBy: search.availableBy }),
  };
}

export function toQuery(search: Search) {
  const anyBudget = search.budget >= BUDGET.max;
  return {
    ...toFilters(search),
    ...(!anyBudget && { maxMonthlyTotalCentavos: search.budget * 100 }),
  };
}

export function adviceFor(
  search: Search,
  prices: { cheapestMonthlyTotalCentavos?: number | null },
  place: { name: string } | null,
): Advice {
  const cheapest = prices.cheapestMonthlyTotalCentavos;
  if (cheapest) {
    return {
      title: "No homes at this budget yet",
      text: `The closest match is ${peso(cheapest)} a month.`,
      button: "Show it",
      changes: { budget: closestBudget(prices) ?? FIRST_SEARCH.budget },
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
