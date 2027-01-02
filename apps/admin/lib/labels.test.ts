import { expect, test } from "vitest";
import {
  dayLabel,
  distanceLabel,
  photosLabel,
  timeLabel,
  waitingLabel,
} from "./labels";

test.each([
  [0, "home", "No homes are waiting"],
  [1, "home", "1 home is waiting"],
  [1_200, "home", "1,200 homes are waiting"],
  [0, "landlord", "No landlords are waiting"],
  [1, "landlord", "1 landlord is waiting"],
  [2, "landlord", "2 landlords are waiting"],
] as const)("%i waiting: %s", (count, what, label) => {
  expect(waitingLabel(count, what)).toBe(label);
});

test("days and times are those of Manila", () => {
  expect(dayLabel("2027-01-01T17:30:00Z")).toBe("January 2, 2027");
  expect(timeLabel("2027-01-01T17:30:00Z")).toMatch(
    /^January 2, 2027.+1:30\sAM$/i,
  );
});

test.each([
  [1, "1 meter"],
  [250, "250 meters"],
  [1_240, "1.2 kilometers"],
])("%i meters", (meters, label) => {
  expect(distanceLabel(meters)).toBe(label);
});

test.each([
  [[], 0, false, ""],
  [["a"], 0, false, "1 photo is new."],
  [["a", "b"], 1, true, "2 photos are new. 1 was removed. The order changed."],
  [[], 2, false, "2 were removed."],
])("new photos %j, %i removed", (added, removed, reordered, label) => {
  expect(photosLabel({ added: new Set(added), removed, reordered })).toBe(
    label,
  );
});
