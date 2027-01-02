"use client";

import { useEffect } from "react";
import { areaAround, circleAround, toBounds } from "@/lib/map";
import { MapNotAvailable } from "./map-not-available";
import { mapCanvas } from "./shapes";
import { useMap } from "./use-map";

const METERS = 400;
const METERS_SHOWN = 1_000;

interface AreaMapProps {
  latitude: number;
  longitude: number;
  styleUrl: string;
}

export function AreaMap({ latitude, longitude, styleUrl }: AreaMapProps) {
  const { container, open, failed } = useMap({
    style: styleUrl,
    bounds: toBounds(areaAround({ latitude, longitude }, METERS_SHOWN)),
    cooperativeGestures: true,
  });

  useEffect(() => {
    if (!open) return;
    const { map } = open;
    const draw = () => {
      const color = getComputedStyle(map.getContainer())
        .getPropertyValue("--color-accent")
        .trim();
      map.addSource("area", {
        type: "geojson",
        data: {
          type: "Polygon",
          coordinates: [circleAround({ latitude, longitude }, METERS)],
        },
      });
      map.addLayer({
        id: "area",
        type: "fill",
        source: "area",
        paint: { "fill-color": color, "fill-opacity": 0.18 },
      });
      map.addLayer({
        id: "area-edge",
        type: "line",
        source: "area",
        paint: { "line-color": color, "line-width": 2 },
      });
    };
    const drawn = map.on("load", draw);
    return () => drawn.unsubscribe();
  }, [open, latitude, longitude]);

  return (
    <section
      className="relative mt-5 h-90 overflow-hidden rounded-[1.375rem] bg-soft"
      aria-label="Map of the area"
    >
      <div ref={container} className={mapCanvas} />
      {failed && <MapNotAvailable />}
    </section>
  );
}
