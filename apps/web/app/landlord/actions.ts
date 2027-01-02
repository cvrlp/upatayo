"use server";

import {
  type CreateLandlordAccountRequest,
  type HomeDetails,
  type HomeTerms,
  joined,
  problemOf,
} from "@upatayo/api-client";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { api, me } from "@/lib/api";

export async function startAccount(account: CreateLandlordAccountRequest) {
  return saved(async () => {
    const { landlordAccounts } = await me();
    if (landlordAccounts.length === 0) {
      await api().createLandlordAccount(account);
    }
  });
}

export async function addHome(accountId: string) {
  let id = "";
  const problem = await saved(async () => {
    id = (await api().startHome(accountId)).id;
  });
  return problem ?? redirect(`/landlord/homes/${id}`);
}

export async function saveHome(
  id: string,
  details: HomeDetails,
  terms: HomeTerms,
) {
  const problems = [
    await problemOf(() => api().changeHomeDetails(id, details)),
    await problemOf(() => api().changeHomeTerms(id, terms)),
  ];
  if (problems.includes(null)) refresh();
  return joined(problems);
}

const changes = {
  send: "submitHome",
  takeBack: "withdrawHome",
  pause: "pauseHome",
  show: "resumeHome",
  rent: "markHomeRented",
} as const;

export type HomeChange = keyof typeof changes;

export async function changeHome(id: string, change: HomeChange) {
  return saved(() => api()[changes[change]](id));
}

export async function removeHome(id: string) {
  const problem = await saved(() => api().removeHome(id));
  return problem ?? redirect("/landlord");
}

export async function orderPhotos(id: string, photoIds: string[]) {
  return saved(() => api().reorderHomePhotos(id, photoIds));
}

export async function deletePhoto(id: string, photoId: string) {
  return saved(() => api().deleteHomePhoto(id, photoId));
}

export async function deleteProof(id: string, documentId: string) {
  return saved(() => api().deleteHomeProof(id, documentId));
}

export async function deleteIdentityDocument(
  accountId: string,
  documentId: string,
) {
  return saved(() => api().deleteIdentityDocument(accountId, documentId));
}

export async function sendIdentity(accountId: string) {
  return saved(() => api().submitVerification(accountId));
}

async function saved(save: () => Promise<unknown>) {
  const problem = await problemOf(save);
  if (!problem) refresh();
  return problem;
}
