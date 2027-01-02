import { expect, test } from "vitest";
import { ApiError } from "./api-error";
import { joined, problemOf } from "./problem";

test("mistakes are kept for each field", async () => {
  const mistakes = {
    title: "Use 80 characters or fewer.",
    "position.latitude": "Choose a point in the Philippines.",
  };

  const problem = await problemOf(() =>
    Promise.reject(new ApiError(400, "Bad Request", mistakes)),
  );

  expect(problem).toEqual({
    errors: {
      title: "Use 80 characters or fewer.",
      position: "Choose a point in the Philippines.",
    },
  });
});

test.each([
  [401, "You are signed out. Sign in again in another tab, then try again."],
  [404, "This page is out of date. Reload it to see the latest."],
  [409, "This page is out of date. Reload it to see the latest."],
  [500, "This could not be saved. Please try again."],
  [0, "This could not be saved. Please try again."],
])("a %i is explained", async (status, message) => {
  const problem = await problemOf(() =>
    Promise.reject(new ApiError(status, "Secret details")),
  );

  expect(problem).toEqual({ message });
});

test("no problem when it worked", async () => {
  expect(await problemOf(async () => {})).toBeNull();
});

test("a mistake in our own code is not hidden", async () => {
  const mistake = new TypeError("x is not a function");

  await expect(problemOf(() => Promise.reject(mistake))).rejects.toBe(mistake);
});

test("the problems of two saves are shown together", () => {
  const title = { errors: { title: "Enter a title." } };
  const rent = { errors: { rentCentavos: "Enter the monthly rent." } };
  const signedOut = { message: "You are signed out." };

  expect(joined([null, null])).toBeNull();
  expect(joined([null, rent])).toEqual(rent);
  expect(joined([title, rent])).toEqual({
    errors: { ...title.errors, ...rent.errors },
  });
  expect(joined([signedOut, signedOut])).toMatchObject(signedOut);
  expect(joined([title, signedOut])).toEqual({ ...title, ...signedOut });
});
