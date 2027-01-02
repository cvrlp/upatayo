import type { ApprovedVersion, HomeDetails } from "@upatayo/api-client";
import { expect, test } from "vitest";
import { changedNames, compareDetails, comparePhotos } from "./changes";

const place = (label: string) => ({
  code: label,
  label,
  level: "BARANGAY" as const,
  latitude: 20,
  longitude: 121,
  name: label,
});

const details: HomeDetails = {
  title: "House by the river",
  description: "A quiet home.",
  houseRules: null,
  barangayCode: "1",
  streetAddress: "12 Example Street",
  position: { latitude: 20.45, longitude: 121.97 },
  bedrooms: 2,
  bathrooms: 1,
  floorAreaSqm: 48,
  furnishing: "UNFURNISHED",
};

const approved: ApprovedVersion = {
  approvedAt: "2027-01-01T00:00:00Z",
  barangay: place("Chanarian, Basco"),
  details,
  photoIds: ["a", "b", "c"],
};

const photos = (...ids: string[]) => ids.map((id) => ({ id }));

const compare = (change: Partial<HomeDetails>, last = approved) =>
  compareDetails({ ...details, ...change }, last.barangay, last);

test("a new home has nothing to compare with", () => {
  const { facts, address, pinMoved } = compareDetails(
    details,
    approved.barangay,
    null,
  );

  expect(facts).toContainEqual({ label: "Bedrooms", value: "2" });
  expect(facts).toContainEqual({ label: "House rules", value: null });
  expect(facts).toContainEqual({
    label: "Floor area",
    value: "48 square meters",
  });
  expect(facts).toContainEqual({ label: "Furniture", value: "Not furnished" });
  expect(address).toEqual([
    { label: "Street address", value: "12 Example Street" },
    { label: "Barangay", value: "Chanarian, Basco" },
  ]);
  expect(pinMoved).toBe(0);
});

test("only what changed shows what it was before", () => {
  const { facts } = compare({ bedrooms: 0, houseRules: "No smoking." });

  expect(facts.filter(({ before }) => before !== undefined)).toEqual([
    { label: "House rules", value: "No smoking.", before: null },
    { label: "Bedrooms", value: "0", before: "2" },
  ]);
});

test("something that was taken out is shown", () => {
  const last = { ...approved, details: { ...details, houseRules: "No pets." } };

  expect(compare({}, last).facts).toContainEqual({
    label: "House rules",
    value: null,
    before: "No pets.",
  });
});

test("a pin that moved says how far", () => {
  const north = { latitude: 20.46, longitude: 121.97 };
  const east = { latitude: 20.45, longitude: 121.98 };

  expect(compare({ position: north }).pinMoved).toBeCloseTo(1_113, -1);
  expect(compare({ position: east }).pinMoved).toBeCloseTo(1_043, -1);
  expect(compare({}).pinMoved).toBe(0);
});

test.each([
  ["nothing changed", ["a", "b", "c"], [], 0, false],
  ["one is new", ["a", "b", "c", "d"], ["d"], 0, false],
  ["a new one is first", ["d", "a", "b", "c"], ["d"], 0, false],
  ["one was removed", ["a", "c"], [], 1, false],
  ["another order", ["b", "a", "c"], [], 0, true],
  ["everything at once", ["d", "c", "a"], ["d"], 1, true],
])("photos: %s", (_name, now, added, removed, reordered) => {
  const changes = comparePhotos(photos(...now), approved);

  expect([...changes.added]).toEqual(added);
  expect(changes).toMatchObject({ removed, reordered });
});

test("the photos of a new home are not marked as new", () => {
  expect(comparePhotos(photos("a", "b"), null)).toEqual({
    added: new Set(),
    removed: 0,
    reordered: false,
  });
});

test("the names of everything that changed", () => {
  const same = comparePhotos(photos("a", "b", "c"), approved);
  const other = comparePhotos(photos("a", "b"), approved);
  const moved = { latitude: 20.46, longitude: 121.97 };

  expect(changedNames(compare({}), same)).toEqual([]);
  expect(
    changedNames(
      compare({ title: "New", streetAddress: "14", position: moved }),
      other,
    ),
  ).toEqual(["title", "street address", "pin", "photos"]);
});
