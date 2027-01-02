import { cookies as pageCookies } from "next/headers";
import { type NextRequest, NextResponse } from "next/server";
import { type CookieConfig, createCookies, type SealedCookie } from "./cookies";
import {
  createOidcClient,
  newSignInFlow,
  type OidcClient,
  type OidcConfig,
  type TokenSet,
} from "./oidc";
import { safeReturnTo } from "./return-to";

export type { OidcClient, SignInFlow, TokenSet } from "./oidc";
export { safeReturnTo } from "./return-to";

export interface AuthConfig extends OidcConfig, CookieConfig {
  privatePaths?: string[];
}

type PageCookies = Awaited<ReturnType<typeof pageCookies>>;

const RENEW_BEFORE_MS = 60_000;

export function createAuth(
  config: AuthConfig,
  oidc: OidcClient = createOidcClient(config),
) {
  const cookies = createCookies(config);

  async function login(request: NextRequest) {
    const returnTo = safeReturnTo(request.nextUrl.searchParams.get("returnTo"));
    const flow = newSignInFlow();
    try {
      const loginPage = await oidc.authorizationUrl(flow);
      return redirect(loginPage, [
        await cookies.seal("flow", { ...flow, returnTo }),
      ]);
    } catch (error) {
      return signInFailed(error);
    }
  }

  async function callback(request: NextRequest) {
    const { search, searchParams } = new URL(request.url);
    const flow = await cookies.open("flow", request.cookies);
    if (!flow || searchParams.get("state") !== flow.state) {
      return signInFailed(
        "the reply does not match a sign-in started in this browser",
      );
    }
    try {
      const tokens = await oidc.exchange(
        ourPage(`/auth/callback${search}`),
        flow,
      );
      const signedIn = await sealTokens(tokens, tokens.refreshToken);
      return redirect(ourPage(flow.returnTo), [
        ...signedIn,
        cookies.clear("flow"),
      ]);
    } catch (error) {
      return signInFailed(error);
    }
  }

  async function logout(request: NextRequest) {
    if (!isFromOurPages(request)) {
      return new NextResponse(null, { status: 403 });
    }
    const goodbye = await oidc.logoutUrl().catch((error) => {
      console.error("Could not end the login server session:", error);
      return ourPage("/");
    });
    return redirect(goodbye, signedOut(), 303);
  }

  function isFromOurPages({ headers }: Request) {
    return headers.get("origin") === ourPage("/").origin;
  }

  async function beforePage(request: NextRequest) {
    const changed = await renewal(request.cookies);
    const response = continueWith(request, changed);
    if (!isPrivate(request)) return response;
    const isSignedIn = await cookies.open("access", request.cookies);
    if (isSignedIn) return response;
    return isInBackground(request)
      ? refuse(changed)
      : askToSignIn(request, changed);
  }

  async function renewal(jar: NextRequest["cookies"] | PageCookies) {
    const access = await cookies.open("access", jar);
    if (access && access.expiresAt - Date.now() > RENEW_BEFORE_MS) return [];
    const refresh = await cookies.open("refresh", jar);
    if (!refresh) return [];

    try {
      const tokens = await oidc.refresh(refresh.token);
      return tokens
        ? await sealTokens(tokens, tokens.refreshToken ?? refresh.token)
        : signedOut();
    } catch (error) {
      console.error("Could not renew a sign-in:", error);
      return [];
    }
  }

  function isPrivate({ method, nextUrl }: NextRequest) {
    const isPage = method === "GET" || method === "HEAD";
    return (
      isPage &&
      config.privatePaths?.some((path) =>
        `${nextUrl.pathname}/`.startsWith(`${path}/`),
      )
    );
  }

  function isInBackground({ headers }: NextRequest) {
    return headers.get("sec-fetch-dest") === "empty";
  }

  function refuse(cookies: SealedCookie[]) {
    return uncached(new NextResponse(null, { status: 401 }), cookies);
  }

  function askToSignIn({ nextUrl }: NextRequest, cookies: SealedCookie[]) {
    const login = ourPage("/auth/login");
    login.searchParams.set("returnTo", `${nextUrl.pathname}${nextUrl.search}`);
    return redirect(login, cookies);
  }

  async function getAccessToken() {
    const access = await cookies.open("access", await pageCookies());
    return access?.token ?? null;
  }

  async function getRenewedAccessToken() {
    const jar = await pageCookies();
    for (const cookie of await renewal(jar)) jar.set(cookie);
    return getAccessToken();
  }

  function sealTokens(
    { accessToken, expiresAt }: TokenSet,
    refreshToken: string | null,
  ) {
    return Promise.all([
      cookies.seal("access", { token: accessToken, expiresAt }),
      refreshToken
        ? cookies.seal("refresh", { token: refreshToken })
        : cookies.clear("refresh"),
    ]);
  }

  function signedOut() {
    return [cookies.clear("access"), cookies.clear("refresh")];
  }

  function signInFailed(reason: unknown) {
    console.error("Sign-in failed:", reason);
    return redirect(ourPage("/?signin=failed"), [cookies.clear("flow")]);
  }

  function ourPage(path: string) {
    return new URL(path, config.appUrl);
  }

  return {
    login,
    callback,
    logout,
    beforePage,
    getAccessToken,
    getRenewedAccessToken,
    isFromOurPages,
  };
}

function redirect(url: URL, cookies: SealedCookie[], status = 307) {
  return uncached(NextResponse.redirect(url, status), cookies);
}

function uncached(response: NextResponse, cookies: SealedCookie[]) {
  response.headers.set("cache-control", "no-store");
  for (const cookie of cookies) response.cookies.set(cookie);
  return response;
}

function continueWith(request: NextRequest, cookies: SealedCookie[]) {
  for (const { name, value } of cookies) {
    if (value) request.cookies.set(name, value);
    else request.cookies.delete(name);
  }
  const response = NextResponse.next({ request });
  for (const cookie of cookies) response.cookies.set(cookie);
  return response;
}
