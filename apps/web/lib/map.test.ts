import { expect, test } from "vitest";
import { areaAround, circleAround, isSameArea } from "./map";

const makati = { latitude: 14.5547, longitude: 121.0244 };

test("an area reaches equally far in every direction", () => {
  const { west, south, east, north } = areaAround(makati, 1_113.2);

  expect(north - makati.latitude).toBeCloseTo(0.01, 6);
  expect(makati.latitude - south).toBeCloseTo(0.01, 6);
  expect(east - makati.longitude).toBeCloseTo(0.01033, 5);
  expect(makati.longitude - west).toBeCloseTo(0.01033, 5);
});

test("a circle is closed and fits in its area", () => {
  const circle = circleAround(makati, 400);
  const { west, south, east, north } = areaAround(makati, 400);

  expect(circle.at(0)).toEqual(circle.at(-1));
  expect(Math.max(...circle.map(([longitude]) => longitude))).toBeCloseTo(east);
  expect(Math.min(...circle.map(([longitude]) => longitude))).toBeCloseTo(west);
  expect(Math.max(...circle.map(([, latitude]) => latitude))).toBeCloseTo(
    north,
  );
  expect(Math.min(...circle.map(([, latitude]) => latitude))).toBeCloseTo(
    south,
  );
});

test("rounding in the address does not make another area", () => {
  const area = { west: 121, south: 14, east: 122, north: 15 };

  expect(isSameArea(area, { ...area, east: 122.00001 })).toBe(true);
  expect(isSameArea(area, { ...area, east: 122.001 })).toBe(false);
});
