import type { HomePageResponse } from "@upatayo/api-client";
import { expect, test, vi } from "vitest";
import { loadHomes } from "./homes";
import { START } from "./search";

test("joins the pages that were asked for", async () => {
  const findHomes = vi
    .fn()
    .mockResolvedValueOnce(page(["a", "b"], "b"))
    .mockResolvedValueOnce(page(["c", "d"], "d"));

  const { homes, hasMore } = await loadHomes(
    { findHomes },
    { ...START, pages: 2 },
  );

  expect(homes.map((home) => home.id)).toEqual(["a", "b", "c", "d"]);
  expect(hasMore).toBe(true);
  expect(findHomes).toHaveBeenNthCalledWith(1, {
    maxMonthlyTotalCentavos: 2_500_000,
  });
  expect(findHomes).toHaveBeenNthCalledWith(2, {
    maxMonthlyTotalCentavos: 2_500_000,
    after: "b",
  });
});

test("stops when there are no more homes", async () => {
  const findHomes = vi.fn().mockResolvedValue(page(["a"], null));

  const { homes, hasMore } = await loadHomes(
    { findHomes },
    { ...START, pages: 20 },
  );

  expect(homes).toHaveLength(1);
  expect(hasMore).toBe(false);
  expect(findHomes).toHaveBeenCalledTimes(1);
});

function page(ids: string[], next: string | null) {
  const homes = ids.map((id) => ({ id }));
  return { homes, next, total: 99 } as HomePageResponse;
}
