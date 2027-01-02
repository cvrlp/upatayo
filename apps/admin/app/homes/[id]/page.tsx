import { Unavailable } from "@upatayo/web-ui";
import type { Metadata } from "next";
import { Suspense } from "react";
import { HomeReview } from "@/components/home-review";
import { openHome } from "@/lib/homes";
import { setting } from "@/lib/settings";

export const metadata: Metadata = { title: "Check a home" };

type Props = Pick<PageProps<"/homes/[id]">, "params">;

export default function HomePage({ params }: Props) {
  return (
    <Suspense>
      <Home params={params} />
    </Suspense>
  );
}

async function Home({ params }: Props) {
  const { id } = await params;
  const review = await openHome(id);
  if (!review) return <Unavailable />;
  return <HomeReview review={review} mapStyle={setting("MAP_STYLE_URL")} />;
}
