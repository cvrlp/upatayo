import {
  mainButton,
  PageTitle,
  SignOutButton,
  Unavailable,
} from "@upatayo/web-ui";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { PageFrame } from "@/components/page-frame";
import { currentPerson, me } from "@/lib/api";

export const metadata: Metadata = { title: "Your account" };

export default function AccountPage() {
  return (
    <PageFrame tab="account">
      <PageTitle>Your account</PageTitle>
      <Suspense>
        <Account />
      </Suspense>
    </PageFrame>
  );
}

async function Account() {
  const person = await currentPerson();
  if (person.state === "signed-out") redirect("/auth/login?returnTo=/account");

  return (
    <>
      {person.state === "signed-in" ? (
        <>
          <p className="mb-6 text-lg/normal text-quiet">
            Signed in as {person.email}
          </p>
          <Link className={`mb-3 ${mainButton}`} href="/landlord">
            {(await me()).landlordAccounts.length > 0
              ? "Your homes"
              : "List your home"}
          </Link>
        </>
      ) : (
        <Unavailable />
      )}
      <SignOutButton />
    </>
  );
}
