"use client";

import { Field } from "@base-ui/react/field";
import { useEffect, useEffectEvent } from "react";
import { MapNotAvailable } from "../map-not-available";
import { mapCanvas } from "../shapes";
import { useMap } from "../use-map";
import { FieldError } from "./fields";

const ZOOM_IN_BARANGAY = 15;
const ZOOM_ON_PIN = 17;
const SMALLEST_MOVE_METERS = 0.5;
const DECIMALS = 6;

interface Position {
  latitude: number;
  longitude: number;
}

interface LocationPickerProps {
  around: Position;
  position: Position | null;
  locked: boolean;
  onPlace: (position: Position) => void;
  styleUrl: string;
}

export function LocationPicker({
  around,
  position,
  locked,
  onPlace,
  styleUrl,
}: LocationPickerProps) {
  const { latitude, longitude } = position ?? around;
  const { container, open, failed } = useMap({
    style: styleUrl,
    center: [longitude, latitude],
    zoom: position ? ZOOM_ON_PIN : ZOOM_IN_BARANGAY,
    cooperativeGestures: true,
  });
  const place = useEffectEvent(onPlace);

  useEffect(() => {
    if (!open) return;
    const { map } = open;
    let last = map.getCenter();
    const moved = map.on("moveend", () => {
      const center = map.getCenter();
      if (center.distanceTo(last) < SMALLEST_MOVE_METERS) return;
      last = center;
      place({
        latitude: Number(center.lat.toFixed(DECIMALS)),
        longitude: Number(center.lng.toFixed(DECIMALS)),
      });
    });
    return () => moved.unsubscribe();
  }, [open]);

  return (
    <Field.Root name="position" className="grid gap-2">
      <p className="font-semibold">Pin on the map</p>
      <div
        className="relative isolate h-90 overflow-hidden rounded-[1.375rem] bg-soft"
        inert={locked}
      >
        <div ref={container} className={mapCanvas} />
        {failed ? <MapNotAvailable /> : <Pin />}
      </div>
      <Field.Control
        type="hidden"
        value={position ? `${position.latitude},${position.longitude}` : ""}
      />
      <p role="status">
        {position
          ? `The pin is set.${locked ? "" : " Move the map to change it."}`
          : "Move the map until the pin is on your home."}
      </p>
      <p className="text-[0.9375rem]/normal text-quiet">
        Renters see an area of about 400 meters. They get the exact address
        after you confirm a viewing.
      </p>
      <FieldError />
    </Field.Root>
  );
}

function Pin() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute top-1/2 left-1/2 w-11 -translate-x-1/2 -translate-y-full fill-accent stroke-white stroke-2 drop-shadow-[0_3px_5px_rgb(0_0_0/0.35)]"
      viewBox="0 0 44 54"
    >
      <path d="M22 53C17 44 4 34 4 20a18 18 0 0 1 36 0c0 14-13 24-18 33Z" />
      <circle className="fill-white" cx="22" cy="20" r="6.5" />
    </svg>
  );
}
