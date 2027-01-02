import {
  type InfiniteData,
  keepPreviousData,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type { HomePageResponse } from "@upatayo/api-client";
import { MOST_PAGES, type Search, toFilters, toQuery } from "@upatayo/shared";
import { api } from "@/api";

const SHORTEST_QUERY = 2;

export function useHomes(search: Search) {
  const client = useQueryClient();
  const query = toQuery(search);
  const queryKey = ["homes", query];

  const homes = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam, signal }) =>
      api.findHomes(
        { ...query, ...(pageParam && { after: pageParam }) },
        signal,
      ),
    initialPageParam: "",
    getNextPageParam: ({ next }, pages) =>
      pages.length < MOST_PAGES ? next : null,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false,
  });

  function startOver() {
    client.setQueryData<InfiniteData<HomePageResponse>>(
      queryKey,
      (loaded) =>
        loaded && {
          pages: loaded.pages.slice(0, 1),
          pageParams: loaded.pageParams.slice(0, 1),
        },
    );
    return homes.refetch();
  }

  return { ...homes, startOver };
}

export function usePrices(search: Search) {
  const filters = toFilters(search);
  return useQuery({
    queryKey: ["prices", filters],
    queryFn: ({ signal }) => api.getHomePrices(filters, signal),
    placeholderData: keepPreviousData,
  });
}

export function useHome(id: string) {
  return useQuery({
    queryKey: ["home", id],
    queryFn: ({ signal }) => api.getHome(id, signal),
  });
}

export function usePlaces(query: string) {
  return useQuery({
    queryKey: ["places", query],
    queryFn: ({ signal }) => api.searchPlaces(query, signal),
    enabled: query.length >= SHORTEST_QUERY,
    placeholderData: keepPreviousData,
  });
}
