import { ApiError, type HomeResponse } from "@upatayo/api-client";
import { cache } from "react";
import { api } from "./api";

type HomeState =
  | { state: "open"; home: HomeResponse }
  | { state: "gone" }
  | { state: "unavailable" };

export const openHome = cache(async (id: string): Promise<HomeState> => {
  try {
    return { state: "open", home: await api().getHome(id) };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    const isGone = error.status === 404 || error.status === 400;
    return { state: isGone ? "gone" : "unavailable" };
  }
});
