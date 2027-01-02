import { Unavailable } from "@upatayo/web-ui";
import type { Metadata } from "next";
import { Suspense } from "react";
import { LandlordReview } from "@/components/landlord-review";
import { homeIn } from "@/lib/home-link";
import { openLandlord } from "@/lib/landlords";

export const metadata: Metadata = { title: "Check a landlord" };

type Props = Pick<PageProps<"/landlords/[id]">, "params" | "searchParams">;

export default function LandlordPage(props: Props) {
  return (
    <Suspense>
      <Landlord {...props} />
    </Suspense>
  );
}

async function Landlord({ params, searchParams }: Props) {
  const [{ id }, { home }] = await Promise.all([params, searchParams]);
  const landlord = await openLandlord(id);
  if (!landlord) return <Unavailable />;
  return (
    <LandlordReview
      landlord={landlord}
      homeId={homeIn(home?.toString() ?? "")}
    />
  );
}
