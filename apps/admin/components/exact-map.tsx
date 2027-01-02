"use client";

import {
  MapMarker,
  MapNotAvailable,
  MapPin,
  mapCanvas,
  useMap,
} from "@upatayo/web-ui/map";

const ZOOM_ON_PIN = 17;

interface ExactMapProps {
  latitude: number;
  longitude: number;
  styleUrl: string;
}

export function ExactMap({ latitude, longitude, styleUrl }: ExactMapProps) {
  const { container, open, failed } = useMap({
    style: styleUrl,
    center: [longitude, latitude],
    zoom: ZOOM_ON_PIN,
    cooperativeGestures: true,
  });

  return (
    <div className="relative isolate h-90 overflow-hidden rounded-[1.375rem] bg-soft">
      <div ref={container} className={mapCanvas} />
      {failed && <MapNotAvailable />}
      {open && (
        <MapMarker open={open} latitude={latitude} longitude={longitude}>
          <MapPin className="-translate-y-1/2" />
        </MapMarker>
      )}
    </div>
  );
}
