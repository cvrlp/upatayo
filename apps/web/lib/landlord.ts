import { ApiError } from "@upatayo/api-client";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { api, me } from "./api";

export function openLandlord(after?: string) {
  return open("/landlord", async () => {
    const { landlordAccounts } = await me();
    const [account] = landlordAccounts;
    if (!account) return { account: null };
    const [page, { status }] = await Promise.all([
      api().getLandlordHomes(account.accountId, after),
      api().getVerification(account.accountId),
    ]);
    return { account, ...page, identity: status };
  });
}

export function openIdentity() {
  return open("/landlord/verification", async () => {
    const { landlordAccounts } = await me();
    const [account] = landlordAccounts;
    if (!account) redirect("/landlord");
    return {
      account,
      verification: await api().getVerification(account.accountId),
    };
  });
}

export function openLandlordHome(id: string) {
  return open(`/landlord/homes/${id}`, () => api().getLandlordHome(id));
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
