"use client";

import type { PlaceResponse } from "@upatayo/api-client";
import { useEffect, useState } from "react";

const PAUSE_AFTER_TYPING = 150;
export const SHORTEST_QUERY = 2;

interface FoundPlaces {
  query: string;
  places: PlaceResponse[] | null;
  failed: boolean;
}

export function useFoundPlaces(query: string) {
  const [found, setFound] = useState<FoundPlaces>({
    query: "",
    places: null,
    failed: false,
  });

  useEffect(() => {
    if (query.length < SHORTEST_QUERY) {
      setFound({ query, places: null, failed: false });
      return;
    }
    const request = new AbortController();
    const pause = setTimeout(async () => {
      const places = await findPlaces(query, request.signal);
      if (!request.signal.aborted) {
        setFound({ query, places, failed: places === null });
      }
    }, PAUSE_AFTER_TYPING);

    return () => {
      clearTimeout(pause);
      request.abort();
    };
  }, [query]);

  return { ...found, upToDate: found.query === query };
}

async function findPlaces(
  query: string,
  signal: AbortSignal,
): Promise<PlaceResponse[] | null> {
  try {
    const params = new URLSearchParams({ query });
    const response = await fetch(`/api/places?${params}`, { signal });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}
