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

test("sends a photo as a file", async () => {
  const api = createApiClient({
    baseUrl,
    getAccessToken: async () => "token-1",
  });
  const photo = new File(["pixels"], "room.jpg", { type: "image/jpeg" });

  await api.addHomePhoto("home-1", photo);

  expect(received.url).toBe("/api/v1/landlord-homes/home-1/photos");
  expect(received.headers.authorization).toBe("Bearer token-1");
  expect(received.headers["content-type"]).toMatch(
    /^multipart\/form-data; boundary=/,
  );
  expect(received.body).toContain('name="file"; filename="room.jpg"');
  expect(received.body).toContain("pixels");
});

test("passes a photo on while it is still arriving", async () => {
  const api = createApiClient({
    baseUrl,
    getAccessToken: async () => "token-1",
  });
  let arrives = (_part: string) => {};
  let ends = () => {};
  const body = new ReadableStream<Uint8Array>({
    start(stream) {
      arrives = (part) => stream.enqueue(new TextEncoder().encode(part));
      ends = () => stream.close();
    },
  });
  const upload = new Request("http://localhost/photos", {
    method: "POST",
    headers: { "content-type": "multipart/form-data; boundary=line" },
    body,
    ...{ duplex: "half" },
  });
  const connected = new Promise((resolve) => server.once("request", resolve));

  arrives("first half, ");
  const added = api.passHomePhotoOn("home-1", upload);
  await connected;
  arrives("second half");
  ends();
  await added;

  expect(received.url).toBe("/api/v1/landlord-homes/home-1/photos");
  expect(received.headers.authorization).toBe("Bearer token-1");
  expect(received.headers["content-type"]).toBe(
    "multipart/form-data; boundary=line",
  );
  expect(received.body).toBe("first half, second half");
});

test("passes IDs and proof on to their own addresses", async () => {
  const api = createApiClient({ baseUrl });
  const upload = () =>
    new Request("http://localhost/files", { method: "POST", body: "a file" });

  await api.passIdentityDocumentOn("account-1", upload());
  expect(received.url).toBe(
    "/api/v1/landlord-accounts/account-1/verification/documents",
  );
  expect(received.body).toBe("a file");

  await api.passHomeProofOn("home-1", upload());
  expect(received.url).toBe("/api/v1/landlord-homes/home-1/proof");
  expect(received.body).toBe("a file");
});

test("opens a file as it is, or says why not", async () => {
  const api = createApiClient({
    baseUrl,
    getAccessToken: async () => "token-1",
  });
  reply = { status: 200, type: "application/pdf", body: "%PDF-1.7" };

  const proof = await api.openHomeProof("home-1", "file-1");
  expect(received.url).toBe("/api/v1/admin/homes/home-1/proof/file-1");
  expect(received.headers.authorization).toBe("Bearer token-1");
  expect(proof.headers.get("content-type")).toBe("application/pdf");
  expect(await proof.text()).toBe("%PDF-1.7");

  await api.openIdentityDocument("account-1", "file-1");
  expect(received.url).toBe(
    "/api/v1/admin/landlords/account-1/documents/file-1",
  );

  reply = { status: 404, body: JSON.stringify({ title: "File not found" }) };
  await expect(api.openHomeProof("home-1", "file-1")).rejects.toMatchObject({
    status: 404,
    message: "File not found",
  });
});

test("says why the backend refused", async () => {
  reply = {
    status: 400,
    type: "application/problem+json",
    body: JSON.stringify({
      title: "Photo not accepted",
      detail: "Use a JPEG or PNG photo.",
    }),
  };

  const error = await createApiClient({ baseUrl })
    .getMe()
    .catch((error) => error);

  expect(error).toBeInstanceOf(ApiError);
  expect(error.detail).toBe("Use a JPEG or PNG photo.");
});

test("puts photos in order", async () => {
  reply = { status: 204 };

  await createApiClient({ baseUrl }).reorderHomePhotos("home-1", ["b", "a"]);

  expect(received.method).toBe("PUT");
  expect(received.url).toBe("/api/v1/landlord-homes/home-1/photos/order");
  expect(JSON.parse(received.body)).toEqual({ photoIds: ["b", "a"] });
});

test("keeps an id inside its own part of the address", async () => {
  await createApiClient({ baseUrl }).getLandlordAccount("../me?x=1");

  expect(received.url).toBe("/api/v1/landlord-accounts/..%2Fme%3Fx%3D1");
});

test("sends the home search in the address", async () => {
  const api = createApiClient({ baseUrl });

  await api.findHomes({
    place: "1380300000",
    bedrooms: 0,
    pets: true,
    furnished: undefined,
    maxMonthlyTotalCentavos: 2_500_000,
  });
  expect(received.url).toBe(
    "/api/v1/homes?place=1380300000&bedrooms=0&pets=true&maxMonthlyTotalCentavos=2500000",
  );

  await api.findHomes();
  expect(received.url).toBe("/api/v1/homes");

  await api.getHomePrices({ bedrooms: 2 });
  expect(received.url).toBe("/api/v1/homes/prices?bedrooms=2");

  await api.getHomesOnMap({ west: 121, south: 14.5, east: 121.1, north: 14.6 });
  expect(received.url).toBe(
    "/api/v1/homes/map?west=121&south=14.5&east=121.1&north=14.6",
  );

  await api.getHome("7f1c");
  expect(received.url).toBe("/api/v1/homes/7f1c");
});

test("finds places by name and by code", async () => {
  const api = createApiClient({ baseUrl });

  await api.searchPlaces("las piñas");
  expect(received.url).toBe("/api/v1/places?query=las%20pi%C3%B1as");

  await api.getPlace("1380300000");
  expect(received.url).toBe("/api/v1/places/1380300000");

  await api.getBarangays("1380300000");
  expect(received.url).toBe("/api/v1/places/1380300000/barangays");
});

test("an old sign-in does not get in the way of browsing", async () => {
  const getAccessToken = async () => "expired-token";

  await createApiClient({ baseUrl, getAccessToken }).findHomes();

  expect(received.headers).not.toHaveProperty("authorization");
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

test("a search can be stopped", async () => {
  const search = new AbortController();
  const homes = createApiClient({ baseUrl }).findHomes({}, search.signal);
  search.abort();

  await expect(homes).rejects.toBeInstanceOf(ApiError);
});
