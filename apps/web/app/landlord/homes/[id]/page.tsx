import { Unavailable } from "@upatayo/web-ui";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BackIcon } from "@/components/icons";
import { HomeForm } from "@/components/landlord/home-form";
import { StateLabel } from "@/components/landlord/state-label";
import { PageFrame } from "@/components/page-frame";
import { openLandlordHome } from "@/lib/landlord";
import { setting } from "@/lib/settings";

export const metadata: Metadata = { title: "Your home" };

type Props = Pick<PageProps<"/landlord/homes/[id]">, "params">;

export default function LandlordHomePage({ params }: Props) {
  return (
    <PageFrame tab="account">
      <Suspense>
        <Home params={params} />
      </Suspense>
    </PageFrame>
  );
}

async function Home({ params }: Props) {
  const { id } = await params;
  const home = await openLandlordHome(id);
  if (!home) return <Unavailable />;

  return (
    <div className="max-w-260">
      <Link
        className="-ml-3.5 inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 font-semibold hover:bg-soft"
        href="/landlord"
      >
        <BackIcon />
        Your homes
      </Link>
      <h1 className="mt-3 font-display text-[clamp(1.875rem,4.4vw,3.25rem)]/[1.08] font-bold tracking-[-0.04em] text-balance wrap-anywhere [word-spacing:0.08em]">
        {home.details.title ?? "New home"}
      </h1>
      <div className="mt-4 mb-9">
        <StateLabel status={home.status} />
      </div>
      <HomeForm key={home.id} home={home} mapStyle={setting("MAP_STYLE_URL")} />
    </div>
  );
}
