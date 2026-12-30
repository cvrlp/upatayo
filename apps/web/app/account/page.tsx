import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { mainButton } from "@/components/buttons";
import { PageTitle } from "@/components/page-title";
import { SignOutButton } from "@/components/sign-out-button";
import { Unavailable } from "@/components/unavailable";
import { currentPerson } from "@/lib/api";

export const metadata: Metadata = { title: "Your account | upatayo" };

export default async function AccountPage() {
  const person = await currentPerson();
  if (person.state === "signed-out") redirect("/auth/login?returnTo=/account");

  return (
    <>
      <PageTitle>Your account</PageTitle>
      {person.state === "signed-in" ? (
        <p className="my-4">Signed in as {person.email}</p>
      ) : (
        <Unavailable />
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        <Link className={mainButton} href="/">
          Home
        </Link>
        <SignOutButton />
      </div>
    </>
  );
}
