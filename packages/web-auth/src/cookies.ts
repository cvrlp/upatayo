import { sealData, unsealData } from "iron-session";
import type { SignInFlow } from "./oidc";

export interface CookieConfig {
  appUrl: string;
  cookiePrefix: string;
  cookieSecret: string;
}

interface Contents {
  access: { token: string; expiresAt: number };
  refresh: { token: string };
  flow: SignInFlow & { returnTo: string };
}

interface CookieJar {
  get(name: string): { value: string } | undefined;
}

export interface SealedCookie {
  name: string;
  value: string;
  maxAge: number;
  path: string;
  httpOnly: boolean;
  sameSite: "lax";
  secure: boolean;
}

const THIRTY_DAYS = 30 * 24 * 60 * 60;
const TEN_MINUTES = 10 * 60;
const LIFETIME_SECONDS = {
  access: THIRTY_DAYS,
  refresh: THIRTY_DAYS,
  flow: TEN_MINUTES,
};

export function createCookies({
  appUrl,
  cookiePrefix,
  cookieSecret,
}: CookieConfig) {
  if (cookieSecret.length < 32)
    throw new Error("cookieSecret needs at least 32 characters");

  const cookie = (
    kind: keyof Contents,
    value: string,
    maxAge: number,
  ): SealedCookie => ({
    name: `${cookiePrefix}_${kind}`,
    value,
    maxAge,
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: appUrl.startsWith("https://"),
  });

  return {
    async seal<K extends keyof Contents>(kind: K, content: Contents[K]) {
      const ttl = LIFETIME_SECONDS[kind];
      return cookie(
        kind,
        await sealData(content, { password: cookieSecret, ttl }),
        ttl,
      );
    },

    async open<K extends keyof Contents>(
      kind: K,
      jar: CookieJar,
    ): Promise<Contents[K] | null> {
      const sealed = jar.get(`${cookiePrefix}_${kind}`)?.value;
      if (!sealed) return null;

      const content = await unsealData<Partial<Contents[K]>>(sealed, {
        password: cookieSecret,
        ttl: LIFETIME_SECONDS[kind],
      });
      return Object.keys(content).length > 0 ? (content as Contents[K]) : null;
    },

    clear: (kind: keyof Contents) => cookie(kind, "", 0),
  };
}
