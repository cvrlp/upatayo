import { expect, test } from "vitest";
import { everywhere, popularPlaces, toPlaceChoice } from "./places";

test("the whole country is the first choice", () => {
  expect(popularPlaces[0]).toBe(everywhere);
  expect(everywhere.code).toBeNull();
});

test("a place says what kind of place it is", () => {
  const place = {
    code: "1380300000",
    label: "Makati, Metro Manila",
    level: "CITY",
  } as const;

  expect(toPlaceChoice(place)).toEqual({
    code: "1380300000",
    label: "Makati, Metro Manila",
    hint: "City or town",
  });
});
