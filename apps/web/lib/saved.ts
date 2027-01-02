import { ApiError, type SavedHome } from "@upatayo/api-client";
import { connection } from "next/server";
import { api } from "./api";
import { auth } from "./auth";

type SavedHomesState =
  | { state: "open"; homes: SavedHome[] }
  | { state: "signed-out" }
  | { state: "unavailable" };

export async function openSavedHomes(): Promise<SavedHomesState> {
  await connection();
  if (!(await auth().getAccessToken())) return { state: "signed-out" };
  try {
    return { state: "open", homes: await api().getSavedHomes() };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return { state: error.status === 401 ? "signed-out" : "unavailable" };
  }
}

export async function savedHomeIds(): Promise<string[] | null> {
  await connection();
  if (!(await auth().getAccessToken())) return null;
  try {
    return await api().getSavedHomeIds();
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return error.status === 401 ? null : [];
  }
}
