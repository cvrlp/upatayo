import { ApiError } from "@upatayo/api-client";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { api } from "./api";

export function openReviews(after?: string) {
  const address = after ? `/reviews?after=${after}` : "/reviews";
  return open(address, () => api().getHomeReviews(after));
}

export function openHome(id: string) {
  return open(`/homes/${id}`, () => api().getHomeForAdmin(id));
}

async function open<T>(address: string, read: () => Promise<T>) {
  await connection();
  try {
    return await read();
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    if (error.status === 401) {
      redirect(`/auth/login?returnTo=${encodeURIComponent(address)}`);
    }
    if (error.status === 404 || error.status === 400) notFound();
    return null;
  }
}
