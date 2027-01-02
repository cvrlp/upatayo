"use client";

import { Combobox } from "@base-ui/react/combobox";
import type { PlaceResponse } from "@upatayo/api-client";
import { BUDGET, budgetLabel } from "@upatayo/shared";
import { useEffect, useState } from "react";
import { field, panel } from "./panel";
import { useSearch } from "./search-provider";

const PAUSE_AFTER_TYPING = 150;
const SHORTEST_QUERY = 2;

interface Choice {
  code: string | null;
  label: string;
  hint: string;
}

const everywhere: Choice = {
  code: null,
  label: "All of the Philippines",
  hint: "Every home we have",
};

const popularPlaces: Choice[] = [
  everywhere,
  {
    code: "1300000000",
    label: "Metro Manila",
    hint: "Makati, Quezon City, Taguig and more",
  },
  { code: "0730600000", label: "Cebu City", hint: "Lahug, IT Park, Mabolo" },
  { code: "1130700000", label: "Davao City", hint: "Matina, Lanang, Buhangin" },
  { code: "0631000000", label: "Iloilo City", hint: "Mandurriao, Jaro, Molo" },
  { code: "1430300000", label: "Baguio", hint: "Session Road, Camp 7" },
];

const levelLabels = {
  REGION: "Region",
  PROVINCE: "Province",
  CITY: "City or town",
  DISTRICT: "District",
  BARANGAY: "Barangay",
};

export function PlacePicker({ place }: { place: PlaceResponse | null }) {
  const { search, change } = useSearch();
  const [query, setQuery] = useState("");
  const { places, failed, upToDate } = useFoundPlaces(query.trim());

  const chosen = place ? toChoice(place) : everywhere;

  return (
    <Combobox.Root
      items={places?.map(toChoice) ?? popularPlaces}
      filter={null}
      autoHighlight
      value={search.area ? null : chosen}
      isItemEqualToValue={(item, value) => item.code === value.code}
      onValueChange={(choice) => {
        if (choice) change({ place: choice.code, area: null });
      }}
      inputValue={query}
      onInputValueChange={setQuery}
    >
      <Combobox.Trigger
        aria-label="Change place"
        className="flex w-full cursor-pointer items-center gap-3.5 rounded-full bg-white py-2 pr-2 pl-6 text-left shadow-[0_6px_20px_rgb(0_0_0/0.07)] ring-1 ring-line transition hover:shadow-[0_8px_26px_rgb(0_0_0/0.13)] hover:ring-line-dark md:min-w-82"
      >
        <span className="min-w-0 flex-1">
          <b className="block truncate leading-[1.3] font-semibold">
            {search.area ? "Map area" : chosen.label}
          </b>
          <small className="block truncate text-sm/[1.35] text-quiet">
            {search.budget >= BUDGET.max
              ? "Any budget"
              : `Up to ${budgetLabel(search.budget)} a month`}
          </small>
        </span>
        <span className="grid size-11 flex-none place-items-center rounded-full bg-accent">
          <svg
            aria-hidden="true"
            className="w-4.75 fill-none stroke-white stroke-[2.4]"
            strokeLinecap="round"
            viewBox="0 0 19 19"
          >
            <circle cx="8" cy="8" r="5.6" />
            <path d="m12.3 12.3 4.5 4.5" />
          </svg>
        </span>
      </Combobox.Trigger>
      <Combobox.Portal>
        <Combobox.Positioner
          className="z-20"
          positionMethod="fixed"
          sideOffset={12}
          collisionPadding={16}
        >
          <Combobox.Popup
            className={`${panel} flex flex-col`}
            aria-label="Places"
          >
            <Combobox.Input
              type="search"
              className={field}
              aria-label="City or town"
              placeholder="Search a city or town"
              onKeyDown={(event) => {
                if (event.key === "Enter" && !upToDate) {
                  event.preventBaseUIHandler();
                }
              }}
            />
            <Combobox.Status className="text-quiet">
              {failed && (
                <p className="mx-2.5 mt-4 mb-1">
                  The search did not work. Please try again.
                </p>
              )}
            </Combobox.Status>
            <Combobox.Empty className="text-quiet">
              <p className="mx-2.5 mt-4 mb-1">
                No city or town with this name. Check the spelling.
              </p>
            </Combobox.Empty>
            <Combobox.List className="mt-2 min-h-0 overflow-y-auto outline-none empty:mt-0">
              {(choice: Choice) => (
                <Combobox.Item
                  key={choice.label}
                  value={choice}
                  className="cursor-pointer rounded-[1.125rem] px-4 py-2.5 outline-none data-highlighted:bg-soft data-selected:bg-accent-soft"
                >
                  <b className="block font-semibold">{choice.label}</b>
                  <small className="block text-[0.9375rem]/normal text-quiet">
                    {choice.hint}
                  </small>
                </Combobox.Item>
              )}
            </Combobox.List>
          </Combobox.Popup>
        </Combobox.Positioner>
      </Combobox.Portal>
    </Combobox.Root>
  );
}

function toChoice({ code, label, level }: PlaceResponse): Choice {
  return { code, label, hint: levelLabels[level] };
}

interface FoundPlaces {
  query: string;
  places: PlaceResponse[] | null;
  failed: boolean;
}

function useFoundPlaces(query: string) {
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
