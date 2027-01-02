import { ApiError } from "@upatayo/api-client";
import { Alert, PageTitle, Unavailable } from "@upatayo/web-ui";
import type { Metadata } from "next";
import { Suspense } from "react";
import { BudgetSlider } from "@/components/budget-slider";
import { Filters } from "@/components/filters";
import { HomeCard } from "@/components/home-card";
import { HomeGrid } from "@/components/home-grid";
import { HomesLoading } from "@/components/homes-loading";
import { NoHomes } from "@/components/no-homes";
import { PageFrame } from "@/components/page-frame";
import { PlacePicker } from "@/components/place-picker";
import { SearchProvider } from "@/components/search-provider";
import { ShowMore } from "@/components/show-more";
import { api, currentPerson } from "@/lib/api";
import { browse, placeOf } from "@/lib/homes";
import { placeAddress, readSearch } from "@/lib/search";
import { setting } from "@/lib/settings";

const CARDS_IN_FIRST_ROW = 4;

type Props = Pick<PageProps<"/">, "searchParams">;

export async function generateMetadata({
  searchParams,
}: Props): Promise<Metadata> {
  const search = readSearch(await searchParams);
  try {
    const place = await placeOf(api(), search);
    const where = place?.label ?? "the Philippines";
    return {
      metadataBase: new URL(setting("APP_URL")),
      title: `Homes for rent in ${where} | upatayo`,
      description: `Find an apartment in ${where}. Every price includes the service fee.`,
      alternates: { canonical: placeAddress(place?.code ?? null) },
    };
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    return {};
  }
}

export default function HomePage({ searchParams }: Props) {
  return (
    <Suspense fallback={<HomesLoading />}>
      <Homes searchParams={searchParams} />
    </Suspense>
  );
}

async function Homes({ searchParams }: Props) {
  const params = await searchParams;
  const [person, results] = await Promise.all([
    currentPerson(),
    browse(api(), readSearch(params)),
  ]);

  if (!results) {
    return (
      <PageFrame>
        <PageTitle>Homes for rent in the Philippines</PageTitle>
        <Unavailable />
      </PageFrame>
    );
  }

  const { search, place, homes, hasMore, prices } = results;
  const signInFailed =
    params.signin === "failed" && person.state === "signed-out";

  return (
    <SearchProvider current={search}>
      <PageFrame search={<PlacePicker place={place} />}>
        {signInFailed && <Alert>Sign-in did not work. Please try again.</Alert>}
        <BudgetSlider prices={prices} />
        <Filters />
        <HomeGrid>
          {homes.map((home, index) => (
            <HomeCard
              key={home.id}
              home={home}
              loadAtOnce={index < CARDS_IN_FIRST_ROW}
            />
          ))}
          {homes.length === 0 && <NoHomes prices={prices} place={place} />}
        </HomeGrid>
        {hasMore && <ShowMore search={search} />}
      </PageFrame>
    </SearchProvider>
  );
}
