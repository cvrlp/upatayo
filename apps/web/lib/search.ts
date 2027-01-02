import type { HomeFilters, HomeSearch, MapArea } from "@upatayo/api-client";
import { BUDGET } from "@upatayo/shared";

export type SearchPath = "/" | "/map";

export interface Search {
  place: string | null;
  area: MapArea | null;
  budget: number;
  bedrooms: number | null;
  pets: boolean;
  furnished: boolean;
  minFloorArea: number | null;
  availableBy: string | null;
  pages: number;
}

export type SearchParams = Record<string, string | string[] | undefined>;

export const START: Search = {
  place: null,
  area: null,
  budget: 25_000,
  bedrooms: null,
  pets: false,
  furnished: false,
  minFloorArea: null,
  availableBy: null,
  pages: 1,
};

export const NO_FILTERS = {
  bedrooms: null,
  pets: false,
  furnished: false,
  minFloorArea: null,
  availableBy: null,
} satisfies Partial<Search>;

const TWO_OR_MORE = 2;
export const MOST_PAGES = 20;

export function readSearch(params: SearchParams): Search {
  const text = (name: string) => [params[name]].flat()[0] ?? "";
  const number = (name: string) =>
    /^\d{1,9}$/.test(text(name)) ? Number(text(name)) : null;

  const area = readArea(text("area"));
  const place = text("place");
  const budget = number("budget");
  const bedrooms = number("bedrooms");
  const availableBy = text("moveIn");

  return {
    place: !area && /^\d{10}$/.test(place) ? place : null,
    area,
    budget: budget === null ? START.budget : onSlider(budget),
    bedrooms: bedrooms === null ? null : Math.min(bedrooms, TWO_OR_MORE),
    pets: text("pets") === "1",
    furnished: text("furnished") === "1",
    minFloorArea: number("size") || null,
    availableBy: isDate(availableBy) ? availableBy : null,
    pages: Math.min(number("pages") || 1, MOST_PAGES),
  };
}

export function addressOf(search: Search, path: SearchPath = "/"): string {
  const params = new URLSearchParams();
  if (search.place) params.set("place", search.place);
  params.set("budget", `${search.budget}`);
  if (search.bedrooms !== null) params.set("bedrooms", `${search.bedrooms}`);
  if (search.pets) params.set("pets", "1");
  if (search.furnished) params.set("furnished", "1");
  if (search.minFloorArea) params.set("size", `${search.minFloorArea}`);
  if (search.availableBy) params.set("moveIn", search.availableBy);
  if (search.area) params.set("area", writeArea(search.area));
  if (search.pages > 1) params.set("pages", `${search.pages}`);
  return `${path}?${params}`;
}

export function placeAddress(place: string | null): string {
  return place ? addressOf({ ...START, place, budget: BUDGET.max }) : "/";
}

export function toFilters(search: Search): HomeFilters {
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

export function toQuery(search: Search): HomeSearch {
  const anyBudget = search.budget >= BUDGET.max;
  return {
    ...toFilters(search),
    ...(!anyBudget && { maxMonthlyTotalCentavos: search.budget * 100 }),
  };
}

function readArea(text: string): MapArea | null {
  const [west, south, east, north, ...others] = text.split("_").map(Number);
  if (others.length > 0 || west === undefined || south === undefined)
    return null;
  if (east === undefined || north === undefined) return null;

  const fitsOnEarth =
    west >= -180 && east <= 180 && south >= -90 && north <= 90;
  return fitsOnEarth && west < east && south < north
    ? { west, south, east, north }
    : null;
}

function writeArea({ west, south, east, north }: MapArea): string {
  return [west, south, east, north].map((side) => +side.toFixed(5)).join("_");
}

function onSlider(pesos: number): number {
  const rounded = Math.round(pesos / BUDGET.step) * BUDGET.step;
  return Math.min(Math.max(rounded, BUDGET.min), BUDGET.max);
}

function isDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  return (
    !Number.isNaN(date.getTime()) && date.toISOString().startsWith(`${text}T`)
  );
}
