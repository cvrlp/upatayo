import { PageTitle, SignOutButton, Unavailable } from "@upatayo/web-ui";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageFrame } from "@/components/page-frame";
import { currentPerson } from "@/lib/api";

export const metadata: Metadata = { title: "Your account" };

export default async function AccountPage() {
  const person = await currentPerson();
  if (person.state === "signed-out") redirect("/auth/login?returnTo=/account");

  return (
    <PageFrame>
      <PageTitle>Your account</PageTitle>
      {person.state === "signed-in" ? (
        <p className="mb-6 text-lg/normal text-quiet">
          Signed in as {person.email}
        </p>
      ) : (
        <Unavailable />
      )}
      <SignOutButton />
    </PageFrame>
  );
}
