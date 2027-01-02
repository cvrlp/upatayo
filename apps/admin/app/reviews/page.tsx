import { PageTitle, Unavailable } from "@upatayo/web-ui";
import type { Metadata } from "next";
import { Suspense } from "react";
import { MoreWaiting } from "@/components/more-waiting";
import { WaitingList } from "@/components/waiting-list";
import { openReviews } from "@/lib/homes";
import { waitingLabel } from "@/lib/labels";

export const metadata: Metadata = { title: "Waiting homes" };

type Props = Pick<PageProps<"/reviews">, "searchParams">;

export default function ReviewsPage({ searchParams }: Props) {
  return (
    <Suspense>
      <Reviews searchParams={searchParams} />
    </Suspense>
  );
}

async function Reviews({ searchParams }: Props) {
  const { after } = await searchParams;
  const reviews = await openReviews(after?.toString());
  if (!reviews) return <Unavailable />;

  const { homes, total, next } = reviews;
  return (
    <>
      <PageTitle>{waitingLabel(total, "home")}</PageTitle>
      {homes.length > 0 && <WaitingList homes={homes} />}
      <MoreWaiting
        path="/reviews"
        things="homes"
        isFirstPage={!after}
        next={next}
      />
    </>
  );
}
