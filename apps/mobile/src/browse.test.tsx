import { onlineManager } from "@tanstack/react-query";
import { act, fireEvent, waitFor } from "@testing-library/react-native";
import { renderRouter, screen } from "expo-router/testing-library";
import { queryClient } from "@/query-client";
import { flat, studio, studioDetails } from "@/testing/homes";

jest.mock("@/settings", () => ({
  settings: { backendUrl: "http://backend.test", loginIssuer: "" },
}));

jest.mock("@/auth/login", () => ({
  createLogin: () => ({
    signIn: jest.fn(),
    refresh: jest.fn(),
    revoke: jest.fn(),
  }),
}));

jest.mock("expo-secure-store", () => ({
  getItemAsync: async () => null,
  setItemAsync: async () => {},
  deleteItemAsync: async () => {},
}));

type Answer = (url: URL) => object | Response | Promise<object | Response>;

const prices = {
  steps: [
    { monthlyTotalCentavos: 1_857_600, homes: 1 },
    { monthlyTotalCentavos: 2_373_600, homes: 1 },
    { monthlyTotalCentavos: 3_921_600, homes: 3 },
  ],
  above: 1,
};
const makati = {
  code: "1380300000",
  name: "Makati",
  label: "Makati, Metro Manila",
  level: "CITY",
  latitude: 14.55,
  longitude: 121.03,
};
const problem = (status: number) =>
  new Response(JSON.stringify({ title: "Problem" }), { status });
const unreachable = () => {
  throw new TypeError("Network request failed");
};

let asked: URL[];
let answers: Record<string, Answer>;

beforeEach(() => {
  asked = [];
  answers = {
    "/api/v1/homes": () => ({ homes: [studio, flat], total: 2, next: null }),
    "/api/v1/homes/prices": () => prices,
    "/api/v1/homes/home-102": () => studioDetails,
    "/api/v1/places": () => [makati],
  };
  const { queries } = queryClient.getDefaultOptions();
  queryClient.setDefaultOptions({ queries: { ...queries, retryDelay: 0 } });
  jest.spyOn(globalThis, "fetch").mockImplementation(async (request) => {
    const url = new URL((request as Request).url);
    asked.push(url);
    const answer = (await answers[url.pathname]?.(url)) ?? problem(401);
    return answer instanceof Response
      ? answer
      : new Response(JSON.stringify(answer));
  });
});

afterEach(() => {
  queryClient.clear();
  onlineManager.setOnline(true);
});

const openApp = (initialUrl = "/") => renderRouter("./src/app", { initialUrl });
const press = async (
  role: "button" | "link" | "radio",
  name: string | RegExp,
) => fireEvent.press(await screen.findByRole(role, { name }));
const slideTo = async (pesos: number) =>
  fireEvent(
    await screen.findByLabelText("What you can pay each month"),
    "valueChange",
    pesos,
  );
const pause = () => act(async () => jest.advanceTimersByTimeAsync(300));
const lastQuestion = () => {
  const question = asked.findLast(
    ({ pathname }) => pathname === "/api/v1/homes",
  );
  return Object.fromEntries(question?.searchParams ?? []);
};
const questions = () =>
  asked.filter(({ pathname }) => pathname === "/api/v1/homes").length;

it("shows homes to a visitor", async () => {
  await openApp();

  expect(
    await screen.findByRole("link", {
      name: "Bright white studio, Poblacion, Makati, Studio, 30 sqm, furnished, ₱18,576 a month",
    }),
  ).toBeVisible();
  expect(screen.getByRole("link", { name: /^Flat with/ })).toBeVisible();
  expect(await screen.findByText("2 homes")).toBeVisible();
  expect(lastQuestion()).toEqual({ maxMonthlyTotalCentavos: "2500000" });
});

it("counts homes while the budget moves and asks once when it stops", async () => {
  await openApp();
  await screen.findByText("2 homes");
  const before = questions();

  await slideTo(30_000);
  await slideTo(35_000);
  await slideTo(40_000);

  expect(screen.getByText("5 homes")).toBeVisible();
  expect(
    screen.getByRole("heading", { name: /₱40,000 a month/ }),
  ).toBeVisible();
  await screen.findByText("Up to ₱40,000 a month");
  await pause();
  expect(questions()).toBe(before + 1);
  expect(lastQuestion()).toEqual({ maxMonthlyTotalCentavos: "4000000" });
});

it("never shows an older reply after a newer one", async () => {
  await openApp();
  await screen.findByRole("link", { name: /^Flat with/ });
  let replyLate = () => {};
  answers["/api/v1/homes"] = (url) =>
    url.searchParams.get("bedrooms") === "1"
      ? new Promise((done) => {
          replyLate = () => done({ homes: [flat], total: 1 });
        })
      : { homes: [studio], total: 1 };

  await press("button", "1 bedroom");
  await pause();
  await press("button", "Studio");
  await screen.findByRole("button", { name: "Studio", selected: true });
  await pause();
  const oldHome = () => screen.queryByRole("link", { name: /^Flat with/ });
  await waitFor(() => expect(oldHome()).toBeNull());

  await act(async () => replyLate());
  await pause();

  expect(screen.getByRole("link", { name: /^Bright white/ })).toBeVisible();
  expect(oldHome()).toBeNull();
});

it("loads more homes at the end of the list", async () => {
  answers["/api/v1/homes"] = (url) =>
    url.searchParams.get("after") === "page-2"
      ? { homes: [flat], total: 2 }
      : { homes: [studio], total: 2, next: "page-2" };
  await openApp();
  await screen.findByRole("link", { name: /^Bright white/ });

  await fireEvent(screen.getByLabelText("Homes"), "endReached");

  expect(await screen.findByRole("link", { name: /^Flat with/ })).toBeVisible();
  expect(screen.getByRole("link", { name: /^Bright white/ })).toBeVisible();
});

it("keeps the homes when more cannot be loaded", async () => {
  answers["/api/v1/homes"] = (url) =>
    url.searchParams.has("after")
      ? unreachable()
      : { homes: [studio], total: 2, next: "page-2" };
  await openApp();
  await screen.findByRole("link", { name: /^Bright white/ });

  await fireEvent(screen.getByLabelText("Homes"), "endReached");

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Cannot load more homes.",
  );
  expect(screen.getByRole("link", { name: /^Bright white/ })).toBeVisible();

  answers["/api/v1/homes"] = () => ({ homes: [flat], total: 2 });
  await press("button", "Try again");

  expect(await screen.findByRole("link", { name: /^Flat with/ })).toBeVisible();
});

it("finds homes in a place", async () => {
  await openApp();

  await press("button", /^Change place/);
  await fireEvent.changeText(
    await screen.findByLabelText("City or town"),
    "mak",
  );
  await press("button", /^Makati, Metro Manila/);

  expect(
    await screen.findByRole("button", {
      name: "Change place, Makati, Metro Manila, Up to ₱25,000 a month",
    }),
  ).toBeVisible();
  await pause();
  expect(lastQuestion()).toEqual({
    maxMonthlyTotalCentavos: "2500000",
    place: "1380300000",
  });
  const typed = asked.filter(({ pathname }) => pathname === "/api/v1/places");
  expect(typed.map(({ search }) => search)).toEqual(["?query=mak"]);
});

it("says so when no place has this name", async () => {
  answers["/api/v1/places"] = () => [];
  await openApp("/places");

  await fireEvent.changeText(
    await screen.findByLabelText("City or town"),
    "xyz",
  );

  expect(
    await screen.findByText(
      "No city or town with this name. Check the spelling.",
    ),
  ).toBeVisible();
});

it("adds filters up and clears them", async () => {
  await openApp();

  await press("button", "Pets allowed");
  await press("button", "More filters");
  await press("radio", "At least 50 square meters");
  await press("button", "Show homes");
  await pause();

  expect(lastQuestion()).toEqual({
    maxMonthlyTotalCentavos: "2500000",
    pets: "true",
    minFloorArea: "50",
  });
  expect(
    screen.getByRole("button", { name: "More filters", selected: true }),
  ).toBeVisible();

  answers["/api/v1/homes"] = (url) =>
    url.searchParams.has("furnished")
      ? { homes: [], total: 0 }
      : { homes: [studio], total: 1 };
  answers["/api/v1/homes/prices"] = () => ({ steps: [], above: 0 });
  await press("button", "Furnished");
  await press("button", "Clear filters");

  expect(
    await screen.findByRole("link", { name: /^Bright white/ }),
  ).toBeVisible();
  for (const name of ["Pets allowed", "Furnished", "More filters"])
    expect(screen.getByRole("button", { name })).not.toBeSelected();
});

it("shows a home and keeps the list for the way back", async () => {
  await openApp();
  await press("link", /^Bright white/);

  expect(
    await screen.findByRole("heading", { name: "Bright white studio" }),
  ).toBeVisible();
  expect(screen.getByText("Offered by Sample Landlord")).toBeVisible();
  expect(screen.getByText("A quiet studio near the river.")).toBeVisible();
  expect(screen.getByText("No smoking.")).toBeVisible();
  expect(screen.getByText("₱18,576")).toBeVisible();

  await press("radio", "Pay in cash");
  expect(screen.getAllByText("₱18,000")[0]).toBeVisible();
  expect(screen.getByText("None")).toBeVisible();

  const before = questions();
  await press("button", "Back");

  expect(await screen.findByRole("link", { name: /^Flat with/ })).toBeVisible();
  expect(screen).toHavePathname("/");
  expect(questions()).toBe(before);
});

it("shows all photos of a home", async () => {
  await openApp("/homes/home-102");

  await press("button", "Show all 2 photos");

  expect(
    await screen.findByLabelText("Bright white studio, 2 of 2"),
  ).toBeVisible();
  await press("button", "Close");
  expect(screen).toHavePathname("/homes/home-102");
});

it.each([404, 400])("says so when a home is gone (%i)", async (status) => {
  answers["/api/v1/homes/home-102"] = () => problem(status);
  await openApp("/homes/home-102");

  expect(
    await screen.findByText("This home is no longer available"),
  ).toBeVisible();

  await press("button", "See other homes");
  expect(screen).toHavePathname("/");
});

it.each([
  ["/", "/api/v1/homes", /^Bright white/],
  ["/homes/home-102", "/api/v1/homes/home-102", "Bright white studio"],
])("says so and tries again when %s cannot load", async (page, path, name) => {
  const working = answers[path] as Answer;
  answers[path] = unreachable;
  await openApp(page);

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Cannot connect to upatayo. Check your internet and try again.",
  );

  answers[path] = working;
  await press("button", "Try again");

  const role = page === "/" ? "link" : "heading";
  expect(await screen.findByRole(role, { name })).toBeVisible();
});

it("continues by itself when the internet is back", async () => {
  onlineManager.setOnline(false);
  await openApp();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Cannot connect to upatayo. Check your internet and try again.",
  );

  await act(async () => onlineManager.setOnline(true));

  expect(
    await screen.findByRole("link", { name: /^Bright white/ }),
  ).toBeVisible();
});

it("leads to the closest home when the budget is too low", async () => {
  answers["/api/v1/homes/prices"] = () => ({
    ...prices,
    cheapestMonthlyTotalCentavos: 1_857_600,
  });
  answers["/api/v1/homes"] = (url) =>
    Number(url.searchParams.get("maxMonthlyTotalCentavos")) < 1_857_600
      ? { homes: [], total: 0 }
      : { homes: [studio], total: 1 };
  await openApp();
  await slideTo(5_000);

  expect(await screen.findByText("No homes at this budget yet")).toBeVisible();

  await press("button", "Show it");

  expect(
    await screen.findByRole("link", { name: /^Bright white/ }),
  ).toBeVisible();
  expect(lastQuestion()).toEqual({ maxMonthlyTotalCentavos: "1900000" });
});
