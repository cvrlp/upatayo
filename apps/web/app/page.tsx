import { ApiError } from "@upatayo/api-client";
import { Alert, PageTitle, Unavailable } from "@upatayo/web-ui";
import type { Metadata } from "next";
import { Suspense } from "react";
import { HomeResults } from "@/components/home-results";
import { HomesLoading } from "@/components/homes-loading";
import { PageFrame } from "@/components/page-frame";
import { PlacePicker } from "@/components/place-picker";
import { SearchProvider } from "@/components/search-provider";
import { SwitchView } from "@/components/switch-view";
import { api, currentPerson } from "@/lib/api";
import { browse, placeOf } from "@/lib/homes";
import { placeAddress, readSearch } from "@/lib/search";
import { setting } from "@/lib/settings";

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
      <PageFrame tab="homes">
        <PageTitle>Homes for rent in the Philippines</PageTitle>
        <Unavailable />
      </PageFrame>
    );
  }

  const signInFailed =
    params.signin === "failed" && person.state === "signed-out";

  return (
    <SearchProvider current={results.search} path="/">
      <PageFrame search={<PlacePicker place={results.place} />} tab="homes">
        {signInFailed && <Alert>Sign-in did not work. Please try again.</Alert>}
        <HomeResults results={results} path="/" />
        <SwitchView
          to="/map"
          className="fixed bottom-22 left-1/2 z-10 -translate-x-1/2 md:bottom-6"
        />
      </PageFrame>
    </SearchProvider>
  );
}
