import { type ApiClient, ApiError } from "@upatayo/api-client";
import { fileApi } from "./api";

const passedOn = [
  "content-disposition",
  "content-length",
  "content-security-policy",
  "content-type",
];

export async function passFile(
  request: Request,
  open: (api: ApiClient) => Promise<Response>,
) {
  if (request.headers.get("sec-fetch-site") !== "same-origin") {
    return new Response(null, { status: 403 });
  }

  try {
    const file = await open(fileApi());
    const headers = new Headers({ "cache-control": "no-store" });
    for (const name of passedOn) {
      const value = file.headers.get(name);
      if (value) headers.set(name, value);
    }
    return new Response(file.body, { headers });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return new Response(null, { status: error.status || 503 });
  }
}
