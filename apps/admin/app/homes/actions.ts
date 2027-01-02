"use server";

import { api } from "@/lib/api";
import { saved } from "@/lib/saved";

export async function approveHome(id: string, revision: number) {
  return saved(() => api().approveHome(id, { revision }));
}

export async function returnHome(id: string, revision: number, reason: string) {
  return saved(() => api().returnHome(id, { revision, reason }));
}

export async function removeHome(id: string, reason: string) {
  return saved(() => api().removeHomeAsAdmin(id, { reason }));
}
