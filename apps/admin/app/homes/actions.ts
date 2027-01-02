"use server";

import { problemOf } from "@upatayo/api-client";
import { refresh } from "next/cache";
import { api } from "@/lib/api";

export async function approveHome(id: string, revision: number) {
  return saved(() => api().approveHome(id, { revision }));
}

export async function returnHome(id: string, revision: number, reason: string) {
  return saved(() => api().returnHome(id, { revision, reason }));
}

export async function removeHome(id: string, reason: string) {
  return saved(() => api().removeHomeAsAdmin(id, { reason }));
}

async function saved(save: () => Promise<unknown>) {
  const problem = await problemOf(save);
  if (!problem) refresh();
  return problem;
}
