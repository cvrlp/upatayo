import type { HomeCard as Home } from "@upatayo/api-client";
import { homeSummary, peso } from "@upatayo/shared";
import { PhotoPager } from "./photo-pager";

interface HomeCardProps {
  home: Home;
  loadAtOnce: boolean;
}

export function HomeCard({ home, loadAtOnce }: HomeCardProps) {
  return (
    <article className="min-w-0">
      <PhotoPager
        title={home.title}
        photos={home.photos}
        loadAtOnce={loadAtOnce}
      />
      <div className="mx-0.5 mt-3.25">
        <h2 className="text-[1.0625rem]/[1.35] font-semibold">{home.spot}</h2>
        <p className="text-quiet">{homeSummary(home)}</p>
        <p className="mt-0.75 text-[1.0625rem]/normal">
          <strong>{peso(home.monthlyTotalCentavos)}</strong> a month
        </p>
      </div>
    </article>
  );
}
