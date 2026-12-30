import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { text } from "node:stream/consumers";
import { afterEach, beforeEach, expect, test } from "vitest";
import { ApiError, createApiClient, loadPerson } from "./index";

const person = {
  id: "7f1c",
  email: "tenant@upatayo.test",
  landlordAccounts: [],
};

let server: Server;
let baseUrl: string;
let received: Pick<IncomingMessage, "method" | "url" | "headers"> & {
  body: string;
};
let reply: { status: number; type?: string; body?: string };

beforeEach(async () => {
  reply = { status: 200, body: JSON.stringify(person) };
  server = createServer(async (request, response) => {
    const { method, url, headers } = request;
    received = { method, url, headers, body: await text(request) };
    response.writeHead(reply.status, {
      "content-type": reply.type ?? "application/json",
    });
    response.end(reply.body);
  });
  await new Promise<void>((ready) => server.listen(0, "127.0.0.1", ready));
  baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

afterEach(() => stopServer());

test("sends the access token", async () => {
  const api = createApiClient({
    baseUrl,
    getAccessToken: async () => "token-1",
  });

  expect(await api.getMe()).toEqual(person);
  expect(received.url).toBe("/api/v1/me");
  expect(received.headers.authorization).toBe("Bearer token-1");
});

test("sends no header when signed out", async () => {
  await createApiClient({ baseUrl, getAccessToken: async () => null }).getMe();

  expect(received.headers).not.toHaveProperty("authorization");
});

test("sends what the person filled in", async () => {
  await createApiClient({ baseUrl }).createLandlordAccount({
    name: "Peña Residences",
    kind: "INDIVIDUAL",
  });

  expect(received.method).toBe("POST");
  expect(received.url).toBe("/api/v1/landlord-accounts");
  expect(JSON.parse(received.body)).toEqual({
    name: "Peña Residences",
    kind: "INDIVIDUAL",
  });
});

test("keeps an id inside its own part of the address", async () => {
  await createApiClient({ baseUrl }).getLandlordAccount("../me?x=1");

  expect(received.url).toBe("/api/v1/landlord-accounts/..%2Fme%3Fx%3D1");
});

test("turns a 400 into ApiError with field messages", async () => {
  reply = {
    status: 400,
    type: "application/problem+json",
    body: JSON.stringify({
      title: "Bad Request",
      errors: { name: "Enter a name." },
    }),
  };

  const error = await failureOf(
    createApiClient({ baseUrl }).createLandlordAccount({
      name: "",
      kind: "INDIVIDUAL",
    }),
  );

  expect(error).toMatchObject({
    status: 400,
    title: "Bad Request",
    errors: { name: "Enter a name." },
  });
});

test.each([
  ["an empty reply", undefined],
  ["a web page", "<h1>Bad Gateway</h1>"],
])("keeps the status when the error is %s", async (_, body) => {
  reply = { status: 502, type: "text/html", body };

  const error = await failureOf(createApiClient({ baseUrl }).getMe());

  expect(error).toMatchObject({ status: 502, title: "Request failed" });
});

test("reports status 0 when the server is unreachable", async () => {
  await stopServer();

  expect(await failureOf(createApiClient({ baseUrl }).getMe())).toMatchObject({
    status: 0,
  });
});

test("reports status 0 when a Wi-Fi login page answers instead", async () => {
  reply = {
    status: 200,
    type: "text/html",
    body: "<h1>Welcome to Hotel Wi-Fi</h1>",
  };

  expect(await failureOf(createApiClient({ baseUrl }).getMe())).toMatchObject({
    status: 0,
  });
});

test("success gives the email", async () => {
  expect(await loadPerson(async () => person)).toEqual({
    state: "signed-in",
    email: "tenant@upatayo.test",
  });
});

test.each([
  [401, "signed-out"],
  [0, "unavailable"],
  [500, "unavailable"],
  [503, "unavailable"],
])("status %i means %s", async (status, state) => {
  const load = () => Promise.reject(new ApiError(status, "Request failed"));

  expect(await loadPerson(load)).toEqual({ state });
});

test("a mistake in our own code is not hidden", async () => {
  const load = () => Promise.reject(new TypeError("email is not a function"));

  await expect(loadPerson(load)).rejects.toThrow(TypeError);
});

async function failureOf(call: Promise<unknown>): Promise<ApiError> {
  const error = await call.catch((reason: unknown) => reason);
  expect(error).toBeInstanceOf(ApiError);
  return error as ApiError;
}

async function stopServer() {
  if (!server.listening) return;
  await new Promise((done) => {
    server.close(done);
    server.closeAllConnections();
  });
}
