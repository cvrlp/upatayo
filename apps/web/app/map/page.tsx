import { PageTitle, Unavailable } from "@upatayo/web-ui";
import type { Metadata } from "next";
import { Suspense } from "react";
import { Filters } from "@/components/filters";
import { HomeMap } from "@/components/home-map";
import { HomeResults } from "@/components/home-results";
import { MapLoading } from "@/components/map-loading";
import { PageFrame } from "@/components/page-frame";
import { PlacePicker } from "@/components/place-picker";
import { SearchProvider } from "@/components/search-provider";
import { api } from "@/lib/api";
import { browseMap } from "@/lib/homes";
import { readSearch } from "@/lib/search";
import { setting } from "@/lib/settings";

export const metadata: Metadata = {
  title: "Map of homes for rent",
  robots: { index: false },
};

type Props = Pick<PageProps<"/map">, "searchParams">;

export default function MapPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<MapLoading />}>
      <HomesOnMap searchParams={searchParams} />
    </Suspense>
  );
}

async function HomesOnMap({ searchParams }: Props) {
  const search = readSearch(await searchParams);
  const results = await browseMap(api(), search);

  if (!results) {
    return (
      <PageFrame>
        <PageTitle>Homes for rent in the Philippines</PageTitle>
        <Unavailable />
      </PageFrame>
    );
  }
  return (
    <SearchProvider current={results.search} path="/map">
      <PageFrame search={<PlacePicker place={results.place} />} layout="map">
        <div className="max-lg:hidden">
          <HomeResults results={results} path="/map" />
        </div>
        <div className="px-edge lg:hidden">
          <h1 className="sr-only">Map of homes for rent</h1>
          <Filters />
        </div>
        <HomeMap results={results} styleUrl={setting("MAP_STYLE_URL")} />
      </PageFrame>
    </SearchProvider>
  );
}
