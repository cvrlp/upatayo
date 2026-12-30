import {
  AuthRequest,
  type DiscoveryDocument,
  exchangeCodeAsync,
  fetchDiscoveryAsync,
  makeRedirectUri,
  Prompt,
  refreshAsync,
  revokeAsync,
  TokenError,
  type TokenResponse,
} from "expo-auth-session";
import type { TokenService, TokenSet } from "./session";

export interface Login extends TokenService {
  signIn(): Promise<TokenSet | null>;
}

const clientId = "upatayo-mobile";

export function createLogin(issuer: string): Login {
  let loginServer: Promise<DiscoveryDocument> | undefined;

  function connect() {
    loginServer ??= fetchDiscoveryAsync(issuer).catch((error) => {
      loginServer = undefined;
      throw error;
    });
    return loginServer;
  }

  return {
    async signIn() {
      const server = await connect();
      const redirectUri = makeRedirectUri({ path: "signed-in" });
      const request = new AuthRequest({
        clientId,
        redirectUri,
        scopes: ["openid", "profile", "email"],
        prompt: Prompt.Login,
      });

      const result = await request.promptAsync(server);
      if (result.type === "error") throw result.error;
      if (result.type !== "success") return null;

      const tokens = await exchangeCodeAsync(
        {
          clientId,
          redirectUri,
          code: result.params.code ?? "",
          extraParams: { code_verifier: request.codeVerifier ?? "" },
        },
        server,
      );
      return toTokenSet(tokens);
    },

    async refresh(refreshToken) {
      try {
        const server = await connect();
        return toTokenSet(
          await refreshAsync({ clientId, refreshToken }, server),
        );
      } catch (error) {
        if (isRefusal(error)) return null;
        throw error;
      }
    },

    async revoke(refreshToken) {
      await revokeAsync({ clientId, token: refreshToken }, await connect());
    },
  };
}

function isRefusal(error: unknown) {
  return error instanceof TokenError && error.code === "invalid_grant";
}

function toTokenSet(tokens: TokenResponse): TokenSet {
  if (!tokens.accessToken) throw new Error("The login server sent no token");
  return {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken ?? null,
    expiresAt: Date.now() + (tokens.expiresIn ?? 0) * 1000,
  };
}
