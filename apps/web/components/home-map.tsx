"use client";

import type {
  HomeGroup,
  HomeMapResponse,
  HomePoint,
  MapArea,
} from "@upatayo/api-client";
import { homesLabel, peso } from "@upatayo/shared";
import { quietButton } from "@upatayo/web-ui";
import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Results } from "@/lib/homes";
import {
  areaAround,
  areaOf,
  isSameArea,
  philippines,
  toBounds,
} from "@/lib/map";
import { addressOf } from "@/lib/search";
import { ChosenHome } from "./chosen-home";
import { MapMarker } from "./map-marker";
import { MapNotAvailable } from "./map-not-available";
import { useSearch } from "./search-provider";
import { mapCanvas, mapFrame } from "./shapes";
import { SwitchView } from "./switch-view";
import { type OpenMap, useMap } from "./use-map";

const SPACE_AROUND_HOMES = { top: 72, right: 56, bottom: 116, left: 56 };
const shortCount = new Intl.NumberFormat("en-PH", { notation: "compact" });
const CLOSEST_ON_OPENING = 15;
const METERS_AROUND_NEIGHBORS = 30;
const MOVE_DURATION = 600;

interface HomeMapProps {
  results: Results & { found: HomeMapResponse };
  styleUrl: string;
}

export function HomeMap({ results, styleUrl }: HomeMapProps) {
  const { search, place, found } = results;
  const router = useRouter();
  const { loading, change } = useSearch();
  const [chosen, setChosen] = useState<string | null>(null);
  const view = JSON.stringify(search.area ?? search.place);
  const [movedFrom, setMovedFrom] = useState<string | null>(null);
  const lastShown = useRef({ view, area: search.area });
  const searched = useRef<MapArea | null>(null);

  const area =
    search.area ?? found.area ?? (place ? areaOf(place) : philippines);
  const fit = {
    padding: search.area ? 0 : SPACE_AROUND_HOMES,
    maxZoom: CLOSEST_ON_OPENING,
  };
  const before =
    lastShown.current.view === view ? lastShown.current.area : null;
  const { container, open, failed } = useMap({
    style: styleUrl,
    bounds: toBounds(before ?? area),
    fitBoundsOptions: before ? { padding: 0 } : fit,
  });

  const showView = useEffectEvent(() => {
    const searchedHere = searched.current && isSameArea(searched.current, area);
    searched.current = null;
    if (!open) return;
    if (!searchedHere)
      open.map.fitBounds(toBounds(area), { ...fit, duration: MOVE_DURATION });
    else if (!isSameArea(shownOn(open), area)) setMovedFrom(view);
  });
  useEffect(() => showView(), [view]);

  const remember = useEffectEvent((open: OpenMap, byPerson: boolean) => {
    lastShown.current = { view, area: shownOn(open) };
    if (byPerson) setMovedFrom(view);
  });
  useEffect(() => {
    if (!open) return;
    const moved = open.map.on("moveend", (event) =>
      remember(open, Boolean(event.originalEvent)),
    );
    return () => moved.unsubscribe();
  }, [open]);

  function searchHere(open: OpenMap) {
    open.map.stop();
    searched.current = shownOn(open);
    change({ area: searched.current, place: null });
  }

  function openGroup(open: OpenMap, group: HomeGroup) {
    if (open.map.getZoom() >= open.map.getMaxZoom()) {
      const area = areaAround(group, METERS_AROUND_NEIGHBORS);
      router.push(addressOf({ ...search, place: null, area, pages: 1 }));
      return;
    }
    open.map.once("moveend", () => searchHere(open));
    open.map.fitBounds(toBounds(group.area), {
      padding: SPACE_AROUND_HOMES,
      duration: MOVE_DURATION,
    });
  }

  return (
    <section className={mapFrame} aria-label="Homes on the map">
      <div ref={container} className={mapCanvas} />
      {failed && <MapNotAvailable />}
      {open &&
        found.homes.map((home) => (
          <MapMarker key={home.id} open={open} {...home}>
            <button
              type="button"
              className="text-[0.9375rem]/none h-8 cursor-pointer rounded-full bg-white px-3 font-sans font-bold shadow-[0_2px_8px_rgb(0_0_0/0.25)] transition-transform hover:scale-106 aria-pressed:bg-accent aria-pressed:text-white motion-reduce:transition-none"
              aria-label={`${shortPrice(home)} a month`}
              aria-pressed={home.id === chosen}
              onClick={() => setChosen(home.id)}
            >
              {shortPrice(home)}
            </button>
          </MapMarker>
        ))}
      {open &&
        found.groups.map((group) => (
          <MapMarker key={JSON.stringify(group.area)} open={open} {...group}>
            <button
              type="button"
              className="text-base/none h-11 min-w-11 cursor-pointer rounded-full bg-accent px-2.5 font-sans font-bold text-white shadow-[0_2px_8px_rgb(0_0_0/0.25)] transition-transform hover:scale-106 motion-reduce:transition-none"
              aria-label={homesLabel(group.homes)}
              onClick={() => openGroup(open, group)}
            >
              {shortCount.format(group.homes)}
            </button>
          </MapMarker>
        ))}
      {open && (loading || movedFrom === view) && (
        <button
          type="button"
          className={`absolute top-3 left-1/2 -translate-x-1/2 shadow-[0_2px_8px_rgb(0_0_0/0.18)] transition-opacity starting:opacity-0 ${loading ? "delay-300" : ""} ${quietButton} bg-white`}
          disabled={loading}
          onClick={() => searchHere(open)}
        >
          {loading ? "Loading homes" : "Search this area"}
        </button>
      )}
      <div className="pointer-events-none absolute inset-x-3 bottom-12 flex flex-col items-center gap-3 *:pointer-events-auto lg:items-start">
        <SwitchView to="/" className="lg:hidden" />
        {found.homes.some(({ id }) => id === chosen) && chosen && (
          <ChosenHome
            key={chosen}
            id={chosen}
            onClose={() => setChosen(null)}
          />
        )}
      </div>
    </section>
  );
}

function shortPrice({ monthlyTotalCentavos }: HomePoint) {
  return peso(Math.ceil(monthlyTotalCentavos / 100) * 100);
}

function shownOn({ map }: OpenMap): MapArea {
  const bounds = map.getBounds();
  return {
    west: bounds.getWest(),
    south: bounds.getSouth(),
    east: bounds.getEast(),
    north: bounds.getNorth(),
  };
}
