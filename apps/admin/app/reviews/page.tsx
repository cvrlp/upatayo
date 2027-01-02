import { PageTitle, quietButton, Unavailable } from "@upatayo/web-ui";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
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
      <PageTitle>{waitingLabel(total)}</PageTitle>
      {homes.length > 0 && <WaitingList homes={homes} />}
      <nav className="mt-9 flex gap-3" aria-label="More waiting homes">
        {after && (
          <Link className={quietButton} href="/reviews">
            Oldest homes
          </Link>
        )}
        {next && (
          <Link className={quietButton} href={`/reviews?after=${next}`}>
            Newer homes
          </Link>
        )}
      </nav>
    </>
  );
}
