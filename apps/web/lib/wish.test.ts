import { afterEach, expect, test, vi } from "vitest";
import { keepWish, takeWish } from "./wish";

const wish = { id: "home-1", save: true };

afterEach(() => {
  vi.useRealTimers();
  sessionStorage.clear();
});

test("a wish can be taken once", () => {
  keepWish(wish);

  expect(takeWish()).toEqual(wish);
  expect(takeWish()).toBeNull();
});

test("a wish is forgotten after ten minutes", () => {
  vi.useFakeTimers();
  keepWish(wish);
  vi.advanceTimersByTime(10 * 60 * 1000);

  expect(takeWish()).toBeNull();
});
