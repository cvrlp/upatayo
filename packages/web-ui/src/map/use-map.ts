"use client";

import type { Map as MapLibreMap, MapOptions } from "maplibre-gl";
import { useEffect, useEffectEvent, useRef, useState } from "react";

type MapTools = typeof import("./map-tools");

export interface OpenMap {
  map: MapLibreMap;
  tools: MapTools;
}

const LOAD_BEFORE_VISIBLE = "300px";
const CLOSEST_ZOOM = 18;
const AROUND_THE_PHILIPPINES: [number, number, number, number] = [
  108, 0, 136, 26,
];

export function useMap(options: Partial<MapOptions>) {
  const container = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<OpenMap | null>(null);
  const [failed, setFailed] = useState(false);

  const create = useEffectEvent((tools: MapTools, element: HTMLElement) => {
    const map = new tools.MapLibreMap({
      container: element,
      maxZoom: CLOSEST_ZOOM,
      maxBounds: AROUND_THE_PHILIPPINES,
      dragRotate: false,
      pitchWithRotate: false,
      touchPitch: false,
      attributionControl: false,
      ...options,
    });
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    map.addControl(
      new tools.AttributionControl({
        compact: false,
        customAttribution: "Places: OCHA, PSA and NAMRIA",
      }),
    );
    map.addControl(new tools.NavigationControl({ showCompass: false }));
    return map;
  });

  useEffect(() => {
    const element = container.current;
    if (!element) return;
    let map: MapLibreMap | undefined;
    let closed = false;

    async function start(element: HTMLElement) {
      try {
        const tools = await import("./map-tools");
        if (closed) return;
        map = create(tools, element);
        const failBeforeStart = () => setFailed(true);
        map.on("error", failBeforeStart);
        map.once("style.load", () => {
          map?.off("error", failBeforeStart);
          map?.on("error", () => {});
        });
        setOpen({ map, tools });
      } catch {
        if (!closed) setFailed(true);
      }
    }

    const nearby = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        nearby.disconnect();
        start(element);
      },
      { rootMargin: LOAD_BEFORE_VISIBLE },
    );
    nearby.observe(element);

    return () => {
      closed = true;
      nearby.disconnect();
      map?.remove();
      setOpen(null);
      setFailed(false);
    };
  }, []);

  return { container, open: failed ? null : open, failed };
}
