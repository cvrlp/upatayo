import {
  createApiClient,
  loadPerson,
  type PersonState,
} from "@upatayo/api-client";
import { connection } from "next/server";
import { cache } from "react";
import { auth } from "./auth";
import { setting } from "./settings";

export const api = cache(() =>
  createApiClient({
    baseUrl: setting("BACKEND_URL"),
    getAccessToken: auth().getAccessToken,
  }),
);

export const uploadApi = () =>
  createApiClient({
    baseUrl: setting("BACKEND_URL"),
    getAccessToken: auth().getRenewedAccessToken,
  });

export const me = cache(() => api().getMe());

export const currentPerson = cache(async (): Promise<PersonState> => {
  await connection();
  const token = await auth().getAccessToken();
  return token ? loadPerson(me) : { state: "signed-out" };
});
