import { BackLink, Unavailable } from "@upatayo/web-ui";
import type { Metadata } from "next";
import { Suspense } from "react";
import { HomeEditor } from "@/components/landlord/home-editor";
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
      <BackLink href="/landlord">Your homes</BackLink>
      <h1 className="mt-3 font-display text-[clamp(1.875rem,4.4vw,3.25rem)]/[1.08] font-bold tracking-[-0.04em] text-balance wrap-anywhere [word-spacing:0.08em]">
        {home.details.title ?? "New home"}
      </h1>
      <HomeEditor
        key={home.id}
        home={home}
        mapStyle={setting("MAP_STYLE_URL")}
      />
    </div>
  );
}
