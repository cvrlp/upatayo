import { act, fireEvent } from "@testing-library/react-native";
import { renderRouter, screen } from "expo-router/testing-library";
import * as SecureStore from "expo-secure-store";
import { login, session } from "@/api";
import type { TokenSet } from "@/auth/session";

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

jest.mock("expo-secure-store", () => {
  const saved = new Map<string, string>();
  return {
    getItemAsync: async (key: string) => saved.get(key) ?? null,
    setItemAsync: async (key: string, value: string) => {
      saved.set(key, value);
    },
    deleteItemAsync: async (key: string) => {
      saved.delete(key);
    },
  };
});

const EMAIL = "tenant@upatayo.test";
const SAVED_KEY = "refresh-token";
const signIn = jest.mocked(login.signIn);
const refresh = jest.mocked(login.refresh);
const revoke = jest.mocked(login.revoke);

let backend: (token: string | null) => Promise<Response>;

const tokens = (): TokenSet => ({
  accessToken: "good-token",
  refreshToken: "saved-sign-in",
  expiresAt: Date.now() + 300_000,
});

function reply(status: number, body: object) {
  return new Response(JSON.stringify(body), { status });
}

const working = async (token: string | null) =>
  token === "Bearer good-token"
    ? reply(200, { email: EMAIL, landlordAccounts: [] })
    : reply(401, { title: "Unauthorized" });

const unreachable = async () => {
  throw new TypeError("Network request failed");
};

beforeEach(async () => {
  backend = working;
  signIn.mockReset().mockResolvedValue(tokens());
  refresh.mockReset().mockResolvedValue(tokens());
  revoke.mockReset().mockResolvedValue();
  await session.end();
  jest
    .spyOn(globalThis, "fetch")
    .mockImplementation(async (request) =>
      backend((request as Request).headers.get("Authorization")),
    );
});

const openApp = () => renderRouter("./src/app", { initialUrl: "/account" });
const press = async (name: string) =>
  fireEvent.press(await screen.findByRole("button", { name }));

it("asks a new person to sign in", async () => {
  await openApp();

  expect(
    await screen.findByRole("heading", { name: "Your account" }),
  ).toBeVisible();
  expect(await screen.findByRole("button", { name: "Sign in" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Sign out" })).toBeNull();
});

it("shows who is signed in after signing in", async () => {
  await openApp();

  await press("Sign in");

  expect(await screen.findByText(`Signed in as ${EMAIL}`)).toBeVisible();
  expect(screen.getByRole("button", { name: "Sign out" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Sign in" })).toBeNull();
  expect(await SecureStore.getItemAsync(SAVED_KEY)).toBe("saved-sign-in");
});

it("still knows the person when the app is opened again", async () => {
  await SecureStore.setItemAsync(SAVED_KEY, "saved-sign-in");

  await openApp();

  expect(await screen.findByText(`Signed in as ${EMAIL}`)).toBeVisible();
  expect(signIn).not.toHaveBeenCalled();
});

it("signs out", async () => {
  await SecureStore.setItemAsync(SAVED_KEY, "saved-sign-in");
  await openApp();

  await press("Sign out");

  expect(await screen.findByRole("button", { name: "Sign in" })).toBeVisible();
  expect(screen.queryByText(`Signed in as ${EMAIL}`)).toBeNull();
  expect(await SecureStore.getItemAsync(SAVED_KEY)).toBeNull();
  expect(revoke).toHaveBeenCalledWith("saved-sign-in");
});

it("shows no error when the person closes the login window", async () => {
  signIn.mockResolvedValue(null);
  await openApp();

  await press("Sign in");
  await act(async () => {});

  expect(screen.getByRole("button", { name: "Sign in" })).toBeVisible();
  expect(screen.queryByRole("alert")).toBeNull();
});

it.each([
  ["the login server fails", () => signIn.mockRejectedValue(new Error())],
  [
    "the backend refuses the new token",
    () => signIn.mockResolvedValue({ ...tokens(), accessToken: "bad-token" }),
  ],
])("says so when %s", async (_, breakSignIn) => {
  breakSignIn();
  await openApp();

  await press("Sign in");

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Sign-in did not work. Please try again.",
  );
  expect(screen.getByRole("button", { name: "Sign in" })).toBeVisible();
});

it.each([
  [
    "the backend cannot be reached",
    () => {
      backend = unreachable;
    },
  ],
  [
    "the login server cannot be reached",
    () => {
      refresh.mockRejectedValueOnce(new TypeError("Network request failed"));
    },
  ],
])("says so and tries again when %s", async (_, disconnect) => {
  await SecureStore.setItemAsync(SAVED_KEY, "saved-sign-in");
  disconnect();
  await openApp();

  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Cannot connect to upatayo. Check your internet and try again.",
  );
  expect(screen.queryByRole("button", { name: "Sign in" })).toBeNull();

  backend = working;
  await press("Try again");

  expect(await screen.findByText(`Signed in as ${EMAIL}`)).toBeVisible();
});

it("shows the account when the login window returns to the app", async () => {
  await renderRouter("./src/app", {
    initialUrl: "/signed-in?code=one-time-code&state=any",
  });

  expect(await screen.findByRole("button", { name: "Sign in" })).toBeVisible();
  expect(screen).toHavePathname("/account");
});
