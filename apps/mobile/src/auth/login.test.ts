import { AuthRequest } from "expo-auth-session";
import { createLogin } from "./login";

jest.mock("expo-constants", () => ({
  ...jest.requireActual("expo-constants"),
  __esModule: true,
  default: {
    executionEnvironment: "standalone",
    expoConfig: jest.requireActual("../../app.json").expo,
  },
}));

jest.mock("expo-crypto", () => {
  const crypto = jest.requireActual("node:crypto");
  return {
    ...jest.requireActual("expo-crypto"),
    getRandomValues: crypto.randomFillSync,
    digestStringAsync: async (_: string, text: string) =>
      crypto.createHash("sha256").update(text).digest("base64"),
  };
});

const { createHash } = jest.requireActual("node:crypto");

const ISSUER = "http://login.test/realms/upatayo";
const NOW = 1_000_000;

const loginServer = {
  authorization_endpoint: `${ISSUER}/auth`,
  token_endpoint: `${ISSUER}/token`,
  revocation_endpoint: `${ISSUER}/revoke`,
};
const newTokens = {
  access_token: "new-access",
  refresh_token: "new-refresh",
  token_type: "Bearer",
  expires_in: 300,
};

type Handler = () => Promise<unknown>;

function answer({ token }: { token?: Handler } = {}) {
  const sent: { url: string; body: URLSearchParams }[] = [];
  jest.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const url = String(input);
    sent.push({ url, body: new URLSearchParams(String(init?.body ?? "")) });
    if (url.endsWith("/openid-configuration")) return reply(loginServer);
    if (url.endsWith("/token")) return reply(await (token ?? ok)());
    return reply({});
  });
  return sent;
}

const ok: Handler = async () => newTokens;

function reply(body: unknown) {
  return {
    headers: new Headers({ "content-type": "application/json" }),
    json: async () => body,
  } as Response;
}

function loginWindow(close: (opened: URL) => string | null) {
  const opened: URL[] = [];
  jest
    .spyOn(AuthRequest.prototype, "promptAsync")
    .mockImplementation(async function (this: AuthRequest, server) {
      const url = new URL(await this.makeAuthUrlAsync(server));
      opened.push(url);
      const returned = close(url);
      return returned ? this.parseReturnUrl(returned) : { type: "cancel" };
    });
  return opened;
}

const signedIn = (opened: URL) =>
  `${opened.searchParams.get("redirect_uri")}?code=one-time-code&state=${opened.searchParams.get("state")}`;

beforeEach(() => {
  jest.spyOn(Date, "now").mockReturnValue(NOW);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("signIn", () => {
  it("asks for the password and returns the tokens", async () => {
    const sent = answer();
    const opened = loginWindow(signedIn);

    expect(await createLogin(ISSUER).signIn()).toEqual({
      accessToken: "new-access",
      refreshToken: "new-refresh",
      expiresAt: NOW + 300_000,
    });

    const page = Object.fromEntries(opened[0]?.searchParams ?? []);
    expect(opened[0]?.origin).toBe("http://login.test");
    expect(page).toMatchObject({
      client_id: "upatayo-mobile",
      redirect_uri: "upatayo://signed-in",
      response_type: "code",
      scope: "openid profile email",
      prompt: "login",
      code_challenge_method: "S256",
    });
    const exchange = Object.fromEntries(sent.at(-1)?.body ?? []);
    expect(exchange).toMatchObject({
      client_id: "upatayo-mobile",
      grant_type: "authorization_code",
      code: "one-time-code",
      redirect_uri: "upatayo://signed-in",
    });
    expect(exchange.code_verifier?.length).toBeGreaterThanOrEqual(43);
    expect(page.code_challenge).toBe(
      createHash("sha256")
        .update(exchange.code_verifier ?? "")
        .digest("base64url"),
    );
  });

  it("returns null when the person closes the login window", async () => {
    answer();
    loginWindow(() => null);

    expect(await createLogin(ISSUER).signIn()).toBeNull();
  });

  it("fails when the reply belongs to another sign-in", async () => {
    const sent = answer();
    loginWindow(() => "upatayo://signed-in?code=stolen&state=someone-else");

    await expect(createLogin(ISSUER).signIn()).rejects.toThrow();
    expect(sent.some(({ url }) => url.endsWith("/token"))).toBe(false);
  });

  it("works on the next try when the login server was unreachable", async () => {
    answer();
    loginWindow(signedIn);
    jest.mocked(fetch).mockRejectedValueOnce(new TypeError("offline"));
    const login = createLogin(ISSUER);

    await expect(login.signIn()).rejects.toThrow("offline");
    expect(await login.signIn()).not.toBeNull();
  });
});

describe("refresh", () => {
  it("returns new tokens", async () => {
    const sent = answer();

    expect(await createLogin(ISSUER).refresh("old-refresh")).toEqual({
      accessToken: "new-access",
      refreshToken: "new-refresh",
      expiresAt: NOW + 300_000,
    });
    expect(Object.fromEntries(sent.at(-1)?.body ?? [])).toMatchObject({
      client_id: "upatayo-mobile",
      grant_type: "refresh_token",
      refresh_token: "old-refresh",
    });
  });

  it("returns null when the login server refuses", async () => {
    answer({ token: async () => ({ error: "invalid_grant" }) });

    expect(await createLogin(ISSUER).refresh("old-refresh")).toBeNull();
  });

  it.each([
    ["has a problem", { error: "server_error" }],
    ["sends a reply without tokens", { message: "busy" }],
  ])("fails when the login server %s", async (_, body) => {
    answer({ token: async () => body });

    await expect(createLogin(ISSUER).refresh("old-refresh")).rejects.toThrow();
  });
});

describe("revoke", () => {
  it("cancels the refresh token at the login server", async () => {
    const sent = answer();

    await createLogin(ISSUER).revoke("old-refresh");

    expect(sent.at(-1)?.url).toBe(`${ISSUER}/revoke`);
    expect(Object.fromEntries(sent.at(-1)?.body ?? [])).toMatchObject({
      client_id: "upatayo-mobile",
      token: "old-refresh",
    });
  });
});
