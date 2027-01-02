import { BackLink, PageTitle, Unavailable } from "@upatayo/web-ui";
import type { Metadata } from "next";
import { Suspense } from "react";
import { IdentityEditor } from "@/components/landlord/identity-editor";
import { PageFrame } from "@/components/page-frame";
import { openIdentity } from "@/lib/landlord";

export const metadata: Metadata = { title: "Your ID" };

export default function IdentityPage() {
  return (
    <PageFrame tab="account">
      <Suspense>
        <Identity />
      </Suspense>
    </PageFrame>
  );
}

async function Identity() {
  const identity = await openIdentity();
  if (!identity) return <Unavailable />;

  return (
    <div className="max-w-260">
      <BackLink href="/landlord">Your homes</BackLink>
      <PageTitle>Your ID</PageTitle>
      <IdentityEditor {...identity} />
    </div>
  );
}
