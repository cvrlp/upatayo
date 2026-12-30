import { createApiClient } from "@upatayo/api-client";
import { createLogin } from "@/auth/login";
import { refreshTokenStore } from "@/auth/refresh-token-store";
import { Session } from "@/auth/session";
import { settings } from "@/settings";

export const login = createLogin(settings.loginIssuer);

export const session = new Session(refreshTokenStore, login);

export const api = createApiClient({
  baseUrl: settings.backendUrl,
  getAccessToken: () => session.getAccessToken(),
});
