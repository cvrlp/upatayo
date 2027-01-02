import type { HomeCard as Home } from "@upatayo/api-client";
import { homeSummary, peso } from "@upatayo/shared";
import Link from "next/link";
import { PhotoPager } from "./photo-pager";
import { SaveHeart } from "./save-button";

interface HomeCardProps {
  home: Home;
  loadAtOnce: boolean;
  wasSaved?: boolean;
}

export function HomeCard({
  home,
  loadAtOnce,
  wasSaved = false,
}: HomeCardProps) {
  const address = `/homes/${home.id}`;

  return (
    <article className="min-w-0">
      <div className="relative">
        <PhotoPager
          address={address}
          title={home.title}
          photos={home.photos}
          loadAtOnce={loadAtOnce}
        />
        <SaveHeart id={home.id} title={home.title} wasSaved={wasSaved} />
      </div>
      <Link className="mx-0.5 block pt-3.25" href={address}>
        <h2 className="text-[1.0625rem]/[1.35] font-semibold">{home.spot}</h2>
        <p className="text-quiet">{homeSummary(home)}</p>
        <p className="mt-0.75 text-[1.0625rem]/normal">
          <strong>{peso(home.monthlyTotalCentavos)}</strong> a month
        </p>
      </Link>
    </article>
  );
}
