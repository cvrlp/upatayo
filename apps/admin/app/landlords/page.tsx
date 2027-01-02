import { PageTitle, Unavailable } from "@upatayo/web-ui";
import type { Metadata } from "next";
import { Suspense } from "react";
import { MoreWaiting } from "@/components/more-waiting";
import { WaitingLandlords } from "@/components/waiting-landlords";
import { waitingLabel } from "@/lib/labels";
import { openLandlordReviews } from "@/lib/landlords";

export const metadata: Metadata = { title: "Waiting landlords" };

type Props = Pick<PageProps<"/landlords">, "searchParams">;

export default function LandlordsPage({ searchParams }: Props) {
  return (
    <Suspense>
      <Landlords searchParams={searchParams} />
    </Suspense>
  );
}

async function Landlords({ searchParams }: Props) {
  const { after } = await searchParams;
  const reviews = await openLandlordReviews(after?.toString());
  if (!reviews) return <Unavailable />;

  const { landlords, total, next } = reviews;
  return (
    <>
      <PageTitle>{waitingLabel(total, "landlord")}</PageTitle>
      {landlords.length > 0 && <WaitingLandlords landlords={landlords} />}
      <MoreWaiting
        path="/landlords"
        things="landlords"
        isFirstPage={!after}
        next={next}
      />
    </>
  );
}
