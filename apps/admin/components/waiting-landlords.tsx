import type { LandlordReviewCard } from "@upatayo/api-client";
import Link from "next/link";
import { timeLabel } from "@/lib/labels";
import { landlordKinds } from "@/lib/landlords";

interface WaitingLandlordsProps {
  landlords: LandlordReviewCard[];
}

export function WaitingLandlords({ landlords }: WaitingLandlordsProps) {
  return (
    <ul className="max-w-220 border-t border-line">
      {landlords.map(({ id, name, kind, sentAt }) => (
        <li key={id} className="relative border-b border-line py-4.5">
          <Link
            className="block truncate text-lg/normal font-semibold after:absolute after:inset-0 hover:underline"
            href={`/landlords/${id}`}
          >
            {name}
          </Link>
          <p className="mt-1 text-quiet">{landlordKinds[kind]}</p>
          <p className="text-quiet">Sent on {timeLabel(sentAt)}</p>
        </li>
      ))}
    </ul>
  );
}
