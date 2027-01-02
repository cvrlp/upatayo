import { NextRequest, type NextResponse } from "next/server";
import { beforeEach, expect, test, vi } from "vitest";
import { createAuth, type OidcClient, type TokenSet } from "./index";

const config = {
  issuer: "https://login.upatayo.test",
  clientId: "upatayo-web",
  clientSecret: "client-secret",
  appUrl: "https://upatayo.test",
  cookiePrefix: "up_web",
  cookieSecret: "a-cookie-secret-used-only-in-these-tests",
  privatePaths: ["/account"],
};

const tokens = (accessToken: string, secondsLeft = 300): TokenSet => ({
  accessToken,
  refreshToken: `refresh-for-${accessToken}`,
  expiresAt: Date.now() + secondsLeft * 1000,
});

const page = vi.hoisted(() => ({ cookies: {} as NextRequest["cookies"] }));
vi.mock("next/headers", () => ({ cookies: async () => page.cookies }));

let browser: Map<string, string>;
let oidc: { [K in keyof OidcClient]: ReturnType<typeof vi.fn<OidcClient[K]>> };
let auth: ReturnType<typeof createAuth>;

beforeEach(() => {
  vi.spyOn(console, "error").mockReturnValue();
  browser = new Map();
  oidc = {
    authorizationUrl: vi.fn(
      async ({ state }) => new URL(`${config.issuer}/login?state=${state}`),
    ),
    exchange: vi.fn(async () => tokens("first")),
    refresh: vi.fn(async () => tokens("second")),
    logoutUrl: vi.fn(async () => new URL(`${config.issuer}/logout`)),
  };
  auth = createAuth(config, oidc);
});

test("signs a person in and takes them back to where they were", async () => {
  const response = await signIn("/account?tab=1");

  expect(response.headers.get("location")).toBe(
    "https://upatayo.test/account?tab=1",
  );
  expect(await tokenSeenByPage()).toBe("first");
  expect([...browser.keys()]).toEqual(["up_web_access", "up_web_refresh"]);
});

test("a return address on another website leads to the home page", async () => {
  const response = await signIn("https://evil.example");

  expect(response.headers.get("location")).toBe("https://upatayo.test/");
});

test("tells the login server our public address, even behind a load balancer", async () => {
  await signIn("/", "http://10.0.0.5:3000");

  const [callbackUrl] = oidc.exchange.mock.calls[0] ?? [];
  expect(callbackUrl?.origin).toBe("https://upatayo.test");
  expect(callbackUrl?.pathname).toBe("/auth/callback");
  expect(callbackUrl?.searchParams.get("code")).toBe("code-1");
});

test("tokens are unreadable in the cookie", async () => {
  await signIn();

  expect(browser.size).toBe(2);
  expect([...browser.values()].join()).not.toContain("first");
});

test("scripts and other websites cannot use the cookies", async () => {
  const response = await signIn();

  expect(response.cookies.getAll()).toHaveLength(3);
  for (const cookie of response.cookies.getAll()) {
    expect(cookie).toMatchObject({
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
    });
  }
});

test("local development works without https", async () => {
  auth = createAuth({ ...config, appUrl: "http://localhost:3000" }, oidc);

  const response = await signIn();

  expect(response.cookies.get("up_web_access")?.value).toBeTruthy();
  expect(response.cookies.get("up_web_access")?.secure).toBeFalsy();
});

test("each cookie stays under 4096 bytes", async () => {
  oidc.exchange.mockResolvedValue({
    accessToken: "a".repeat(1500),
    refreshToken: "r".repeat(2000),
    expiresAt: Date.now() + 300_000,
  });

  const response = await signIn();

  const sizes = response.headers.getSetCookie().map((cookie) => cookie.length);
  expect(sizes).toHaveLength(3);
  expect(Math.max(...sizes)).toBeLessThan(4096);
});

test("no cache may keep a sign-in reply", async () => {
  const login = await auth.login(visit("/auth/login"));
  const callback = await signIn();

  expect(login.headers.get("cache-control")).toBe("no-store");
  expect(callback.headers.get("cache-control")).toBe("no-store");
});

test("a fresh sign-in is left alone", async () => {
  await signIn();

  await openPage();

  expect(oidc.refresh).not.toHaveBeenCalled();
  expect(await tokenSeenByPage()).toBe("first");
});

test("a visitor who is not signed in is left alone", async () => {
  await openPage();

  expect(oidc.refresh).not.toHaveBeenCalled();
  expect(await tokenSeenByPage()).toBeNull();
});

test("a sign-in ending within 60 seconds is renewed", async () => {
  oidc.exchange.mockResolvedValue(tokens("first", 59));
  await signIn();

  const response = await openPage();

  expect(oidc.refresh).toHaveBeenCalledWith("refresh-for-first");
  expect(await tokenSeenByPage(response)).toBe("second");
  expect(await tokenSeenByPage()).toBe("second");
});

test("renewal keeps the old refresh token when no new one is sent", async () => {
  oidc.exchange.mockResolvedValue(tokens("first", 0));
  oidc.refresh.mockResolvedValue({
    ...tokens("second", 0),
    refreshToken: null,
  });
  await signIn();

  await openPage();
  await openPage();

  expect(oidc.refresh.mock.calls).toEqual([
    ["refresh-for-first"],
    ["refresh-for-first"],
  ]);
});

test("a refused renewal signs the person out", async () => {
  oidc.exchange.mockResolvedValue(tokens("first", 0));
  oidc.refresh.mockResolvedValue(null);
  await signIn();

  const response = await openPage();

  expect(await tokenSeenByPage(response)).toBeNull();
  expect([...browser.keys()]).toEqual([]);
});

test("a login server outage does not sign the person out", async () => {
  oidc.exchange.mockResolvedValue(tokens("first", 30));
  oidc.refresh.mockRejectedValueOnce(new Error("login server is down"));
  await signIn();

  await openPage();
  expect(await tokenSeenByPage()).toBe("first");

  await openPage();
  expect(await tokenSeenByPage()).toBe("second");
});

test("a request that skips the page check renews its own sign-in", async () => {
  oidc.exchange.mockResolvedValue(tokens("first", 59));
  await signIn();
  page.cookies = visit("/").cookies;

  expect(await auth.getRenewedAccessToken()).toBe("second");
  expect(oidc.refresh).toHaveBeenCalledTimes(1);
  expect(await auth.getRenewedAccessToken()).toBe("second");
  expect(oidc.refresh).toHaveBeenCalledTimes(1);
});

test("a request that skips the page check gets no token after a refused renewal", async () => {
  oidc.exchange.mockResolvedValue(tokens("first", 0));
  oidc.refresh.mockResolvedValue(null);
  await signIn();
  page.cookies = visit("/").cookies;

  expect(await auth.getRenewedAccessToken()).toBeNull();
});

test("a private page asks a visitor to sign in and come back", async () => {
  const response = await openPage("/account/bills?year=2027");

  expect(response.status).toBe(307);
  expect(response.headers.get("location")).toBe(
    "https://upatayo.test/auth/login?returnTo=%2Faccount%2Fbills%3Fyear%3D2027",
  );
});

test("a private page loading in the background does not start a sign-in", async () => {
  const response = await loadInBackground("/account");

  expect(response.status).toBe(401);
  expect(response.headers.get("location")).toBeNull();
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect([...browser.keys()]).toEqual([]);
});

test("a private page loads in the background for a signed-in person", async () => {
  await signIn();

  const response = await loadInBackground("/account");

  expect(response.status).toBe(200);
});

test("a refused renewal in the background signs the person out", async () => {
  oidc.exchange.mockResolvedValue(tokens("first", 30));
  oidc.refresh.mockResolvedValue(null);
  await signIn();

  const response = await loadInBackground("/account");

  expect(response.status).toBe(401);
  expect([...browser.keys()]).toEqual([]);
});

test("a form sent from a private page is not thrown away", async () => {
  const response = await auth.beforePage(
    new NextRequest("https://upatayo.test/account", { method: "POST" }),
  );

  expect(response.headers.get("location")).toBeNull();
});

test("a page with a similar address stays public", async () => {
  const response = await openPage("/accounting");

  expect(response.headers.get("location")).toBeNull();
});

test("a private page opens for a signed-in person", async () => {
  await signIn();

  const response = await openPage("/account");

  expect(response.headers.get("location")).toBeNull();
});

test("a private page asks to sign in again after a refused renewal", async () => {
  oidc.exchange.mockResolvedValue(tokens("first", 30));
  oidc.refresh.mockResolvedValue(null);
  await signIn();

  const response = await openPage("/account");

  expect(response.headers.get("location")).toBe(
    "https://upatayo.test/auth/login?returnTo=%2Faccount",
  );
  expect([...browser.keys()]).toEqual([]);
});

test("a cookie changed by hand counts as signed out", async () => {
  await signIn();
  const sealed = browser.get("up_web_access") ?? "";
  browser.set("up_web_access", sealed.replace(/.{3}$/, "abc"));

  expect(await tokenSeenByPage()).toBeNull();
});

test("callback with the wrong state is refused", async () => {
  await startSignIn();

  const response = keep(
    await auth.callback(visit("/auth/callback?code=code-1&state=wrong")),
  );

  expectSignInFailed(response);
  expect(oidc.exchange).not.toHaveBeenCalled();
});

test("callback that nobody started here is refused", async () => {
  const response = keep(
    await auth.callback(visit("/auth/callback?code=code-1&state=")),
  );

  expectSignInFailed(response);
  expect(oidc.exchange).not.toHaveBeenCalled();
});

test("a sign-in the login server rejects is reported on the home page", async () => {
  oidc.exchange.mockRejectedValue(new Error("access_denied"));

  expectSignInFailed(await signIn());
});

test("a login server outage while signing in is reported on the home page", async () => {
  oidc.authorizationUrl.mockRejectedValue(new Error("login server is down"));

  expectSignInFailed(keep(await auth.login(visit("/auth/login"))));
});

test("logout forgets the person and ends their login server session", async () => {
  await signIn();

  const response = keep(
    await auth.logout(logoutRequest("https://upatayo.test")),
  );

  expect(response.status).toBe(303);
  expect(response.headers.get("location")).toBe(
    "https://login.upatayo.test/logout",
  );
  expect([...browser.keys()]).toEqual([]);
});

test("logout works while the login server is down", async () => {
  oidc.logoutUrl.mockRejectedValue(new Error("login server is down"));
  await signIn();

  const response = keep(
    await auth.logout(logoutRequest("https://upatayo.test")),
  );

  expect(response.headers.get("location")).toBe("https://upatayo.test/");
  expect([...browser.keys()]).toEqual([]);
});

test.each(["https://evil.example", "null", null])(
  "logout ignores requests from other sites (origin %s)",
  async (origin) => {
    await signIn();

    const response = keep(await auth.logout(logoutRequest(origin)));

    expect(response.status).toBe(403);
    expect(await tokenSeenByPage()).toBe("first");
  },
);

test("a cookie secret that is too short is refused at startup", () => {
  expect(() => createAuth({ ...config, cookieSecret: "short" }, oidc)).toThrow(
    "cookieSecret",
  );
});

function visit(
  path: string,
  origin = config.appUrl,
  init: { method?: string } = {},
) {
  const cookie = [...browser]
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");
  return new NextRequest(new URL(path, origin), {
    ...init,
    headers: { cookie },
  });
}

function keep(response: NextResponse) {
  for (const { name, value } of response.cookies.getAll()) {
    if (value) browser.set(name, value);
    else browser.delete(name);
  }
  return response;
}

async function startSignIn(returnTo = "/") {
  const path = `/auth/login?returnTo=${encodeURIComponent(returnTo)}`;
  const response = keep(await auth.login(visit(path)));
  return new URL(response.headers.get("location") ?? "").searchParams.get(
    "state",
  );
}

async function signIn(returnTo?: string, origin?: string) {
  const state = await startSignIn(returnTo);
  return keep(
    await auth.callback(
      visit(`/auth/callback?code=code-1&state=${state}`, origin),
    ),
  );
}

async function openPage(path = "/") {
  return keep(await auth.beforePage(visit(path)));
}

async function loadInBackground(path: string) {
  const request = visit(path);
  request.headers.set("sec-fetch-dest", "empty");
  return keep(await auth.beforePage(request));
}

async function tokenSeenByPage(response?: NextResponse) {
  const passedOn = response?.headers.get("x-middleware-request-cookie") ?? "";
  page.cookies = response
    ? new NextRequest(config.appUrl, { headers: { cookie: passedOn } }).cookies
    : visit("/").cookies;
  return auth.getAccessToken();
}

function logoutRequest(origin: string | null) {
  const request = visit("/auth/logout", undefined, { method: "POST" });
  if (origin) request.headers.set("origin", origin);
  return request;
}

function expectSignInFailed(response: NextResponse) {
  expect(response.headers.get("location")).toBe(
    "https://upatayo.test/?signin=failed",
  );
  expect([...browser.keys()]).toEqual([]);
}
