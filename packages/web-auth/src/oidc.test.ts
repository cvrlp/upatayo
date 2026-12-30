import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, expect, test } from "vitest";
import { createOidcClient, newSignInFlow, type OidcClient } from "./oidc";

let server: Server;
let issuer: string;
let replies: { discovery: number; token: { status: number; body: object } };
let oidc: OidcClient;

beforeEach(async () => {
  replies = { discovery: 200, token: { status: 200, body: {} } };
  server = createServer((request, response) => {
    const isDiscovery = request.url?.endsWith(
      "/.well-known/openid-configuration",
    );
    const { status, body } = isDiscovery
      ? { status: replies.discovery, body: discoveryDocument() }
      : replies.token;
    response.writeHead(status, { "content-type": "application/json" });
    response.end(JSON.stringify(body));
  });
  await new Promise<void>((ready) => server.listen(0, "127.0.0.1", ready));
  issuer = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  oidc = createOidcClient({
    issuer,
    clientId: "upatayo-web",
    clientSecret: "client-secret",
    appUrl: "https://upatayo.test",
  });
});

afterEach(async () => {
  await new Promise((done) => {
    server.close(done);
    server.closeAllConnections();
  });
});

test("asks the login server for a protected sign-in", async () => {
  const flow = newSignInFlow();

  const url = await oidc.authorizationUrl(flow);

  expect(`${url.origin}${url.pathname}`).toBe(`${issuer}/authorize`);
  expect(Object.fromEntries(url.searchParams)).toMatchObject({
    client_id: "upatayo-web",
    redirect_uri: "https://upatayo.test/auth/callback",
    response_type: "code",
    scope: "openid profile email",
    state: flow.state,
    nonce: flow.nonce,
    code_challenge_method: "S256",
  });
  expect(url.href).not.toContain(flow.verifier);
});

test("every sign-in gets its own secrets", () => {
  const values = [newSignInFlow(), newSignInFlow()].flatMap((flow) =>
    Object.values(flow),
  );

  expect(new Set(values).size).toBe(6);
});

test("a renewal gives the new tokens", async () => {
  replies.token.body = {
    access_token: "new",
    token_type: "Bearer",
    expires_in: 300,
  };

  const tokens = await oidc.refresh("old-refresh");

  expect(tokens).toMatchObject({ accessToken: "new", refreshToken: null });
  expect(Math.round(((tokens?.expiresAt ?? 0) - Date.now()) / 1000)).toBe(300);
});

test("a refused renewal gives null", async () => {
  replies.token = { status: 400, body: { error: "invalid_grant" } };

  expect(await oidc.refresh("ended")).toBeNull();
});

test.each([
  ["the login server breaks", 503, {}],
  ["our own password is wrong", 401, { error: "invalid_client" }],
])("a renewal is not called refused when %s", async (_, status, body) => {
  replies.token = { status, body };

  await expect(oidc.refresh("still-good")).rejects.toThrow();
});

test("recovers after the login server was down", async () => {
  replies.discovery = 503;
  await expect(oidc.logoutUrl()).rejects.toThrow();

  replies.discovery = 200;
  const url = await oidc.logoutUrl();

  expect(`${url.origin}${url.pathname}`).toBe(`${issuer}/logout`);
  expect(url.searchParams.get("post_logout_redirect_uri")).toBe(
    "https://upatayo.test/",
  );
  expect(url.searchParams.get("client_id")).toBe("upatayo-web");
});

function discoveryDocument() {
  return {
    issuer,
    authorization_endpoint: `${issuer}/authorize`,
    token_endpoint: `${issuer}/token`,
    end_session_endpoint: `${issuer}/logout`,
    jwks_uri: `${issuer}/keys`,
  };
}
