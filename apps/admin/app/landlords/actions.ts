"use server";

import { api } from "@/lib/api";
import { saved } from "@/lib/saved";

export async function approveLandlord(id: string, revision: number) {
  return saved(() => api().approveLandlord(id, { revision }));
}

export async function returnLandlord(
  id: string,
  revision: number,
  reason: string,
) {
  return saved(() => api().returnLandlord(id, { revision, reason }));
}
