import { PageTitle, quietButton, Unavailable } from "@upatayo/web-ui";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AddHome } from "@/components/landlord/add-home";
import { HomeList } from "@/components/landlord/home-list";
import { IdentityNotice } from "@/components/landlord/identity-notice";
import { StartForm } from "@/components/landlord/start-form";
import { PageFrame } from "@/components/page-frame";
import { openLandlord } from "@/lib/landlord";

export const metadata: Metadata = { title: "List your home" };

type Props = PageProps<"/landlord">;

export default function LandlordPage({ searchParams }: Props) {
  return (
    <PageFrame tab="account">
      <Suspense>
        <Landlord searchParams={searchParams} />
      </Suspense>
    </PageFrame>
  );
}

async function Landlord({ searchParams }: Pick<Props, "searchParams">) {
  const { after } = await searchParams;
  const landlord = await openLandlord(after?.toString());

  if (!landlord) return <Unavailable />;
  if (!landlord.account) {
    return (
      <>
        <PageTitle>List your home</PageTitle>
        <p className="mb-9 max-w-[44ch] text-lg/normal text-quiet">
          Renters find it on upatayo, and you receive the full rent you ask for.
        </p>
        <StartForm />
      </>
    );
  }

  const { account, homes, next, identity } = landlord;
  return (
    <>
      <PageTitle>Your homes</PageTitle>
      {homes.length === 0 && !after && (
        <p className="mb-6 text-lg/normal text-quiet">
          You have no homes yet. Add the first one and finish it whenever you
          like.
        </p>
      )}
      <AddHome accountId={account.accountId} />
      <IdentityNotice status={identity} />
      <div className="mt-9">
        {homes.length > 0 && <HomeList homes={homes} />}
      </div>
      <nav className="mt-9 flex gap-3" aria-label="More of your homes">
        {after && (
          <Link className={quietButton} href="/landlord">
            Newest homes
          </Link>
        )}
        {next && (
          <Link className={quietButton} href={`/landlord?after=${next}`}>
            Older homes
          </Link>
        )}
      </nav>
    </>
  );
}
