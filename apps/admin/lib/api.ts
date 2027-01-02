import {
  createApiClient,
  loadPerson,
  type PersonState,
} from "@upatayo/api-client";
import { connection } from "next/server";
import { auth } from "./auth";
import { setting } from "./settings";

export function api() {
  return createApiClient({
    baseUrl: setting("BACKEND_URL"),
    getAccessToken: auth().getAccessToken,
  });
}

export function fileApi() {
  return createApiClient({
    baseUrl: setting("BACKEND_URL"),
    getAccessToken: auth().getRenewedAccessToken,
  });
}

export async function currentPerson(): Promise<PersonState> {
  await connection();
  const token = await auth().getAccessToken();
  return token ? loadPerson(api().getAdminMe) : { state: "signed-out" };
}
