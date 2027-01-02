"use server";

import type {
  CreateLandlordAccountRequest,
  HomeDetails,
  HomeTerms,
} from "@upatayo/api-client";
import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { api, me } from "@/lib/api";
import { joined, problemOf } from "@/lib/problem";

export async function startAccount(account: CreateLandlordAccountRequest) {
  const problem = await problemOf(async () => {
    const { landlordAccounts } = await me();
    if (landlordAccounts.length === 0) {
      await api().createLandlordAccount(account);
    }
  });
  if (!problem) refresh();
  return problem;
}

export async function addHome(accountId: string) {
  let id = "";
  const problem = await problemOf(async () => {
    id = (await api().startHome(accountId)).id;
  });
  if (problem) return problem;
  refresh();
  redirect(`/landlord/homes/${id}`);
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
