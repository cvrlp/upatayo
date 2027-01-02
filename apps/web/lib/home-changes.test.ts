import type { HomeDetails } from "@upatayo/api-client";
import { expect, test } from "vitest";
import { needsNewApproval } from "./home-changes";

const saved: HomeDetails = {
  title: "Corner flat",
  description: "A quiet home.\nWith a balcony.",
  houseRules: null,
  barangayCode: "1380300021",
  streetAddress: "12 Example Street",
  position: { latitude: 14.565, longitude: 121.03 },
  bedrooms: 2,
  bathrooms: 1,
  floorAreaSqm: 48,
  furnishing: "FURNISHED",
};

test.each(["PUBLISHED", "PAUSED", "RENTED"] as const)(
  "changed details of a home that is %s need approval again",
  (status) => {
    const home = { status, details: saved };

    expect(needsNewApproval(home, { ...saved, title: "Loft" })).toBe(true);
    expect(
      needsNewApproval(home, {
        ...saved,
        position: { latitude: 14.566, longitude: 121.03 },
      }),
    ).toBe(true);
    expect(needsNewApproval(home, { ...saved, houseRules: "Quiet" })).toBe(
      true,
    );
  },
);

test("the same details need no new approval", () => {
  const home = { status: "PUBLISHED", details: saved } as const;

  expect(needsNewApproval(home, { ...saved })).toBe(false);
  expect(
    needsNewApproval(home, {
      ...saved,
      title: " Corner flat ",
      houseRules: "",
      position: { longitude: 121.03, latitude: 14.565 },
    }),
  ).toBe(false);
});

test("a draft can always be changed", () => {
  const home = { status: "DRAFT", details: saved } as const;

  expect(needsNewApproval(home, { ...saved, title: "Loft" })).toBe(false);
});
