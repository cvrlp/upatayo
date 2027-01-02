import { act } from "@testing-library/react-native";
import { router } from "expo-router";
import { screen } from "expo-router/testing-library";
import { login, session } from "@/api";
import { redirectSystemPath } from "@/app/+native-intent";
import type { TokenSet } from "@/auth/session";
import { queryClient } from "@/query-client";
import {
  inTab,
  openApp,
  pause,
  press,
  waitForMessageToGo,
} from "@/testing/app";
import {
  answers,
  asked,
  done,
  problem,
  startBackend,
  unreachable,
} from "@/testing/backend";
import { flat, studio, studioDetails } from "@/testing/homes";

jest.mock("@/settings", () => ({
  settings: { backendUrl: "http://backend.test", loginIssuer: "" },
}));

jest.mock("@/auth/login", () => ({
  createLogin: () => ({
    signIn: jest.fn(),
    refresh: jest.fn(),
    revoke: jest.fn().mockResolvedValue(undefined),
  }),
}));

jest.mock("expo-secure-store", () => ({
  getItemAsync: async () => null,
  setItemAsync: async () => {},
  deleteItemAsync: async () => {},
}));

const MINE = "/api/v1/me/saved-homes";
const STUDIO = `${MINE}/${studio.id}`;
const FLAT = `${MINE}/${flat.id}`;
const signIn = jest.mocked(login.signIn);

let saved: string[];

const tokens = (): TokenSet => ({
  accessToken: "good-token",
  refreshToken: null,
  expiresAt: Date.now() + 300_000,
});

const change = (id: string) => (_: URL, method: string) => {
  saved = saved.filter((other) => other !== id);
  if (method === "PUT") saved = [id, ...saved];
  return done();
};

beforeEach(async () => {
  saved = [];
  signIn.mockReset().mockResolvedValue(tokens());
  startBackend({
    "/api/v1/homes": () => ({ homes: [studio, flat], total: 2, next: null }),
    "/api/v1/homes/prices": () => ({ steps: [], above: 0 }),
    "/api/v1/homes/home-102": () => studioDetails,
    "/api/v1/me": async () =>
      (await session.getAccessToken())
        ? { email: "tenant@upatayo.test", landlordAccounts: [] }
        : problem(401),
    [`${MINE}/ids`]: () => saved,
    [MINE]: () =>
      saved.map((id) => ({
        id,
        home: [studio, flat].find((home) => home.id === id) ?? null,
      })),
    [STUDIO]: change(studio.id),
    [FLAT]: change(flat.id),
  });
  const { queries } = queryClient.getDefaultOptions();
  queryClient.setDefaultOptions({ queries: { ...queries, retryDelay: 0 } });
  await session.start(tokens());
});

afterEach(async () => {
  await waitForMessageToGo();
  queryClient.clear();
  await session.end();
});

const heart = (title: string) =>
  inTab("Homes").findByRole("button", { name: `Save ${title}` });
const pressHeart = (title: string, tab: "Homes" | "Saved" = "Homes") =>
  press("button", `Save ${title}`, inTab(tab));
const savedLink = (name: RegExp) => inTab("Saved").findByRole("link", { name });
const changes = () =>
  asked
    .filter(({ method }) => method !== "GET")
    .map(({ method, url }) => `${method} ${url.pathname}`);
const openTab = (path: "/" | "/saved" | "/account") =>
  act(async () => router.navigate(path));

describe("hearts", () => {
  it("show which homes are saved", async () => {
    saved = [flat.id];
    await openApp();

    expect(await heart(flat.title)).toBeSelected();
    expect(await heart(studio.title)).not.toBeSelected();
  });

  it("save and remove a home", async () => {
    await openApp();

    await pressHeart(studio.title);
    await pause();
    expect(await heart(studio.title)).toBeSelected();
    expect(await heart(flat.title)).not.toBeSelected();
    expect(saved).toEqual([studio.id]);

    await pressHeart(studio.title);
    await pause();
    expect(await heart(studio.title)).not.toBeSelected();
    expect(saved).toEqual([]);
  });

  it("change before the backend answers, and the last tap counts", async () => {
    let answer = () => {};
    const working = answers[STUDIO] ?? unreachable;
    answers[STUDIO] = async (url, method) => {
      await new Promise<void>((resolve) => {
        answer = resolve;
      });
      return working(url, method);
    };
    await openApp();

    await pressHeart(studio.title);
    await pause();
    expect(await heart(studio.title)).toBeSelected();

    await pressHeart(studio.title);
    await pause();
    expect(await heart(studio.title)).not.toBeSelected();
    expect(changes()).toEqual([`PUT ${STUDIO}`]);

    await act(async () => answer());
    await pause();
    expect(await heart(studio.title)).not.toBeSelected();
    await act(async () => answer());
    await pause();

    expect(changes()).toEqual([`PUT ${STUDIO}`, `DELETE ${STUDIO}`]);
    expect(await heart(studio.title)).not.toBeSelected();
    expect(saved).toEqual([]);
  });

  it.each([
    [
      "the home is gone",
      () => problem(404),
      "This home is no longer available.",
    ],
    [
      "the list is full",
      () => problem(409),
      "You can save up to 200 homes. Remove one first.",
    ],
    [
      "there is no internet",
      unreachable,
      "This home could not be saved. Please try again.",
    ],
  ])("go back and say so when %s", async (_, answer, message) => {
    answers[STUDIO] = answer;
    await openApp();

    await pressHeart(studio.title);

    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(await heart(studio.title)).not.toBeSelected();

    await waitForMessageToGo();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("save a home from its own page", async () => {
    await openApp("/homes/home-102");

    await press("button", "Save this home");
    await pause();

    expect(
      await screen.findByRole("button", { name: "Save this home" }),
    ).toBeSelected();
    expect(saved).toEqual([studio.id]);
  });
});

describe("a visitor who taps a heart", () => {
  beforeEach(() => session.end());

  it("signs in and comes back with the home saved", async () => {
    await openApp();

    await pressHeart(studio.title);

    expect(await screen.findByRole("alert")).toHaveTextContent("Home saved.");
    expect(await heart(studio.title)).toBeSelected();
    expect(saved).toEqual([studio.id]);
    expect(screen).toHavePathname("/");
  });

  it("sees nothing change after closing the login window", async () => {
    signIn.mockResolvedValue(null);
    await openApp();

    await pressHeart(studio.title);
    await pause();

    expect(signIn).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(await heart(studio.title)).not.toBeSelected();
    expect(changes()).toEqual([]);
  });

  it("is told when sign-in did not work", async () => {
    signIn.mockRejectedValue(new Error());
    await openApp();

    await pressHeart(studio.title);

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Sign-in did not work. Please try again.",
    );
    expect(changes()).toEqual([]);
  });
});

it("asks to sign in again when the sign-in is no longer valid", async () => {
  const working = answers[STUDIO] ?? unreachable;
  answers[STUDIO] = () => {
    answers[STUDIO] = working;
    return problem(401);
  };
  await openApp();

  await pressHeart(studio.title);

  expect(await screen.findByRole("alert")).toHaveTextContent("Home saved.");
  expect(signIn).toHaveBeenCalledTimes(1);
  expect(saved).toEqual([studio.id]);
});

it("forgets the saved homes of a person who signs out", async () => {
  saved = [studio.id];
  await openApp();
  expect(await heart(studio.title)).toBeSelected();

  await openTab("/account");
  await press("button", "Sign out", inTab("Account"));
  await openTab("/");
  expect(await heart(studio.title)).not.toBeSelected();

  saved = [flat.id];
  await openTab("/account");
  await press("button", "Sign in", inTab("Account"));
  await openTab("/");
  await pause();

  expect(await heart(studio.title)).not.toBeSelected();
  expect(await heart(flat.title)).toBeSelected();
});

describe("the Saved tab", () => {
  it("asks a visitor to sign in and then shows the homes", async () => {
    await session.end();
    saved = [studio.id];
    await openApp("/saved");

    expect(
      await screen.findByText("Sign in to see the homes you saved."),
    ).toBeVisible();
    await press("button", "Sign in", inTab("Saved"));

    expect(await savedLink(/^Bright white/)).toBeVisible();
    expect(screen).toHavePathname("/saved");
  });

  it("leads to the homes when nothing is saved", async () => {
    await openApp("/saved");

    expect(
      await screen.findByText(
        "You have no saved homes yet. Tap the heart on a home to keep it here.",
      ),
    ).toBeVisible();
    await press("button", "See homes");

    expect(screen).toHavePathname("/");
  });

  it("removes a home that is no longer available", async () => {
    saved = ["home-gone", studio.id];
    answers[`${MINE}/home-gone`] = change("home-gone");
    await openApp("/saved");

    expect(
      await screen.findByText("This home is no longer available."),
    ).toBeVisible();
    await press("button", "Remove");
    await pause();

    expect(screen.queryByText("This home is no longer available.")).toBeNull();
    expect(await savedLink(/^Bright white/)).toBeVisible();
    expect(saved).toEqual([studio.id]);
  });

  it("is up to date each time it is opened", async () => {
    saved = [flat.id];
    await openApp("/saved");
    expect(await savedLink(/^Flat with/)).toBeVisible();

    await pressHeart(flat.title, "Saved");
    await pause();
    expect(await savedLink(/^Flat with/)).toBeVisible();

    await openTab("/");
    await pressHeart(studio.title);
    await pause();
    await openTab("/saved");
    await pause();

    expect(await savedLink(/^Bright white/)).toBeVisible();
    expect(
      inTab("Saved").queryByRole("link", { name: /^Flat with/ }),
    ).toBeNull();
  });

  it("says so and tries again when it cannot load", async () => {
    saved = [studio.id];
    const working = answers[MINE] ?? unreachable;
    answers[MINE] = unreachable;
    await openApp("/saved");

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Cannot connect to upatayo. Check your internet and try again.",
    );

    answers[MINE] = working;
    await press("button", "Try again");

    expect(await savedLink(/^Bright white/)).toBeVisible();
  });
});

it("stays on the page, or opens the account, when the login window returns", () => {
  const path = "upatayo://signed-in?code=one-time-code&state=any";

  expect(redirectSystemPath({ path, initial: false })).toBeNull();
  expect(redirectSystemPath({ path, initial: true })).toBe("/account");
  expect(
    redirectSystemPath({ path: "upatayo://homes/home-102", initial: false }),
  ).toBe("upatayo://homes/home-102");
});
