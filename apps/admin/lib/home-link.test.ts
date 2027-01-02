import { expect, test } from "vitest";
import { homeIn } from "./home-link";

const id = "01a2d5f0-cb04-7a43-94cf-884c33020c80";

test.each([
  `https://upatayo.test/homes/${id}`,
  `https://upatayo.test/homes/${id}?photo=2`,
  `  http://localhost:3000/homes/${id.toUpperCase()}/ `,
  id,
])("finds the home in %s", (link) => {
  expect(homeIn(link)).toBe(id);
});

test.each(["", "https://example.com", "House by the river", `${id}0`])(
  "finds no home in %j",
  (link) => {
    expect(homeIn(link)).toBeNull();
  },
);
