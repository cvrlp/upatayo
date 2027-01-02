import { homeSummary, peso } from "@upatayo/shared";
import { Unavailable } from "@upatayo/web-ui";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackToHomes } from "@/components/back-to-homes";
import { HomeDetails } from "@/components/home-details";
import { HomeLoading } from "@/components/home-loading";
import { PageFrame } from "@/components/page-frame";
import { openHome } from "@/lib/home";
import { setting } from "@/lib/settings";

type Props = Pick<PageProps<"/homes/[id]">, "params">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const result = await openHome(id);
  if (result.state !== "open") return {};

  const { home } = result;
  const title = `${home.title} in ${home.spot}`;
  const price = `${peso(home.monthlyTotalCentavos)} a month`;
  const description = `${price}, service fee included. ${homeSummary(home)}.`;
  const address = `/homes/${home.id}`;
  const images = home.photos
    .slice(0, 1)
    .map(({ large, width, height }) => ({ url: large, width, height }));

  return {
    metadataBase: new URL(setting("APP_URL")),
    title,
    description,
    alternates: { canonical: address },
    openGraph: {
      title,
      description,
      url: address,
      siteName: "upatayo",
      images,
    },
  };
}

export default function HomePage({ params }: Props) {
  return (
    <PageFrame layout="photos">
      <BackToHomes />
      <Suspense fallback={<HomeLoading />}>
        <Home params={params} />
      </Suspense>
    </PageFrame>
  );
}

async function Home({ params }: Props) {
  const { id } = await params;
  const result = await openHome(id);

  if (result.state === "gone") notFound();
  if (result.state === "unavailable") {
    return (
      <div className="pt-20 md:pt-4">
        <Unavailable />
      </div>
    );
  }
  return <HomeDetails home={result.home} mapStyle={setting("MAP_STYLE_URL")} />;
}
