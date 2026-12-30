import * as openid from "openid-client";

export interface OidcConfig {
  issuer: string;
  clientId: string;
  clientSecret: string;
  appUrl: string;
}

export interface SignInFlow {
  state: string;
  nonce: string;
  verifier: string;
}

export interface TokenSet {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: number;
}

export interface OidcClient {
  authorizationUrl(flow: SignInFlow): Promise<URL>;
  exchange(callbackUrl: URL, flow: SignInFlow): Promise<TokenSet>;
  refresh(refreshToken: string): Promise<TokenSet | null>;
  logoutUrl(): Promise<URL>;
}

const LOGIN_SERVER_TIMEOUT_SECONDS = 5;

export function newSignInFlow(): SignInFlow {
  return {
    state: openid.randomState(),
    nonce: openid.randomNonce(),
    verifier: openid.randomPKCECodeVerifier(),
  };
}

export function createOidcClient({
  issuer,
  clientId,
  clientSecret,
  appUrl,
}: OidcConfig): OidcClient {
  let loginServer: Promise<openid.Configuration> | undefined;

  function connect() {
    loginServer ??= openid
      .discovery(new URL(issuer), clientId, clientSecret, undefined, {
        timeout: LOGIN_SERVER_TIMEOUT_SECONDS,
        execute: issuer.startsWith("http://")
          ? [openid.allowInsecureRequests]
          : [],
      })
      .catch((error) => {
        loginServer = undefined;
        throw error;
      });
    return loginServer;
  }

  return {
    async authorizationUrl({ state, nonce, verifier }) {
      return openid.buildAuthorizationUrl(await connect(), {
        redirect_uri: new URL("/auth/callback", appUrl).href,
        scope: "openid profile email",
        state,
        nonce,
        code_challenge: await openid.calculatePKCECodeChallenge(verifier),
        code_challenge_method: "S256",
      });
    },

    async exchange(callbackUrl, { state, nonce, verifier }) {
      const tokens = await openid.authorizationCodeGrant(
        await connect(),
        callbackUrl,
        {
          expectedState: state,
          expectedNonce: nonce,
          pkceCodeVerifier: verifier,
          idTokenExpected: true,
        },
      );
      return toTokenSet(tokens);
    },

    async refresh(refreshToken) {
      try {
        return toTokenSet(
          await openid.refreshTokenGrant(await connect(), refreshToken),
        );
      } catch (error) {
        if (isRefusal(error)) return null;
        throw error;
      }
    },

    async logoutUrl() {
      return openid.buildEndSessionUrl(await connect(), {
        post_logout_redirect_uri: new URL("/", appUrl).href,
      });
    },
  };
}

function isRefusal(error: unknown) {
  return (
    error instanceof openid.ResponseBodyError && error.error === "invalid_grant"
  );
}

function toTokenSet(tokens: openid.TokenEndpointResponse): TokenSet {
  return {
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token ?? null,
    expiresAt: Date.now() + (tokens.expires_in ?? 0) * 1000,
  };
}
