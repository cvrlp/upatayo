"use client";

import { type ReactNode, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { OpenMap } from "./use-map";

interface MapMarkerProps {
  open: OpenMap;
  latitude: number;
  longitude: number;
  children: ReactNode;
}

export function MapMarker({
  open: { map, tools },
  latitude,
  longitude,
  children,
}: MapMarkerProps) {
  const [element] = useState(() => {
    const element = document.createElement("div");
    element.className = "hover:z-10 focus-within:z-10 has-aria-pressed:z-20";
    return element;
  });

  useEffect(() => {
    const marker = new tools.Marker({ element })
      .setLngLat([longitude, latitude])
      .addTo(map);
    return () => {
      marker.remove();
    };
  }, [map, tools, element, latitude, longitude]);

  return createPortal(children, element);
}
