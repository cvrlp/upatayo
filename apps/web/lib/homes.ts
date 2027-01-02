import {
  type ApiClient,
  ApiError,
  type HomeCard,
  type PlaceResponse,
} from "@upatayo/api-client";
import { toFilters, toQuery } from "@upatayo/shared";
import { cache } from "react";
import type { Search } from "./search";

export type Results = NonNullable<Awaited<ReturnType<typeof browse>>>;

export async function browse(backend: ApiClient, wanted: Search) {
  try {
    const place = await placeOf(backend, wanted);
    const search = { ...wanted, place: place?.code ?? null };
    const [list, prices] = await Promise.all([
      loadHomes(backend, search),
      backend.getHomePrices(toFilters(search)),
    ]);
    return { search, place, prices, ...list };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return null;
  }
}

export async function browseMap(backend: ApiClient, wanted: Search) {
  try {
    const place = await placeOf(backend, wanted);
    const search = { ...wanted, place: place?.code ?? null };
    const [results, found] = await Promise.all([
      browse(backend, search),
      backend.getHomesOnMap(toQuery(search)),
    ]);
    return results && { ...results, found };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return null;
  }
}

export async function loadHomes(
  backend: Pick<ApiClient, "findHomes">,
  search: Search,
): Promise<{ homes: HomeCard[]; hasMore: boolean }> {
  const query = toQuery(search);
  let page = await backend.findHomes(query);
  const homes = [...page.homes];

  for (let loaded = 1; loaded < search.pages && page.next; loaded++) {
    page = await backend.findHomes({ ...query, after: page.next });
    homes.push(...page.homes);
  }
  return { homes, hasMore: Boolean(page.next) };
}

export async function placeOf(
  backend: ApiClient,
  { place }: Search,
): Promise<PlaceResponse | null> {
  return place ? findPlace(backend, place) : null;
}

const findPlace = cache(
  async (backend: ApiClient, code: string): Promise<PlaceResponse | null> => {
    try {
      return await backend.getPlace(code);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) return null;
      throw error;
    }
  },
);
