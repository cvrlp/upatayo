import type { SavedHome } from "@upatayo/api-client";
import { mainButton, PageTitle, Unavailable } from "@upatayo/web-ui";
import type { Metadata } from "next";
import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { GoneHome } from "@/components/gone-home";
import { HomeCard } from "@/components/home-card";
import { GridLoading } from "@/components/homes-loading";
import { PageFrame } from "@/components/page-frame";
import { homeGrid } from "@/components/shapes";
import { openSavedHomes } from "@/lib/saved";

const CARDS_IN_FIRST_ROW = 4;

export const metadata: Metadata = { title: "Saved homes" };

export default function SavedPage() {
  return (
    <PageFrame tab="saved">
      <PageTitle>Saved homes</PageTitle>
      <Suspense fallback={<GridLoading />}>
        <Saved />
      </Suspense>
    </PageFrame>
  );
}

async function Saved() {
  const result = await openSavedHomes();

  if (result.state === "unavailable") return <Unavailable />;
  if (result.state === "signed-out") {
    return (
      <Advice text="Sign in to see the homes you saved.">
        <a className={mainButton} href="/auth/login?returnTo=/saved">
          Sign in
        </a>
      </Advice>
    );
  }
  if (result.homes.length === 0) {
    return (
      <Advice text="You have no saved homes yet. Tap the heart on a home to keep it here.">
        <Link className={mainButton} href="/">
          See homes
        </Link>
      </Advice>
    );
  }
  return <SavedHomes homes={result.homes} />;
}

function SavedHomes({ homes }: { homes: SavedHome[] }) {
  return (
    <section className={homeGrid} aria-label="Saved homes">
      {homes.map(({ id, home }, index) =>
        home ? (
          <HomeCard
            key={id}
            home={home}
            loadAtOnce={index < CARDS_IN_FIRST_ROW}
            wasSaved
          />
        ) : (
          <GoneHome key={id} id={id} />
        ),
      )}
    </section>
  );
}

function Advice({ text, children }: { text: string; children: ReactNode }) {
  return (
    <>
      <p className="mb-6 max-w-[40ch] text-lg/normal text-quiet">{text}</p>
      {children}
    </>
  );
}
