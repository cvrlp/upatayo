import type { MapArea, PlaceResponse } from "@upatayo/api-client";

interface Position {
  latitude: number;
  longitude: number;
}

const METERS_PER_DEGREE = 111_320;
const SMALLEST_DIFFERENCE = 0.0001;
const CORNERS = 64;

const metersAround = {
  REGION: 100_000,
  PROVINCE: 50_000,
  CITY: 8_000,
  DISTRICT: 3_000,
  BARANGAY: 1_500,
};

export const philippines = {
  west: 116.9,
  south: 4.6,
  east: 126.6,
  north: 21.1,
};

export function areaOf(place: PlaceResponse): MapArea {
  return areaAround(place, metersAround[place.level]);
}

export function areaAround(
  { latitude, longitude }: Position,
  meters: number,
): MapArea {
  const up = meters / METERS_PER_DEGREE;
  const across = up / Math.cos(toRadians(latitude));
  return {
    west: longitude - across,
    south: latitude - up,
    east: longitude + across,
    north: latitude + up,
  };
}

export function circleAround(
  { latitude, longitude }: Position,
  meters: number,
): [number, number][] {
  const { east, north } = areaAround({ latitude, longitude }, meters);
  return Array.from({ length: CORNERS + 1 }, (_, corner) => {
    const angle = ((corner % CORNERS) / CORNERS) * 2 * Math.PI;
    return [
      longitude + (east - longitude) * Math.cos(angle),
      latitude + (north - latitude) * Math.sin(angle),
    ];
  });
}

export function isSameArea(one: MapArea, other: MapArea): boolean {
  return (["west", "south", "east", "north"] as const).every(
    (side) => Math.abs(one[side] - other[side]) < SMALLEST_DIFFERENCE,
  );
}

export function toBounds({
  west,
  south,
  east,
  north,
}: MapArea): [number, number, number, number] {
  return [west, south, east, north];
}

function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180;
}
