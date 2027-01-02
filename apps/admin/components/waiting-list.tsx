import type { HomeReviewCard } from "@upatayo/api-client";
import { Label } from "@upatayo/web-ui";
import Image from "next/image";
import Link from "next/link";
import { timeLabel } from "@/lib/labels";

export function WaitingList({ homes }: { homes: HomeReviewCard[] }) {
  return (
    <ul className="max-w-220 border-t border-line">
      {homes.map(({ id, title, spot, photo, submittedAt, isNew }) => (
        <li
          key={id}
          className="relative flex items-center gap-4.5 border-b border-line py-4.5 md:gap-6"
        >
          <div className="size-26 flex-none overflow-hidden rounded-2xl bg-soft md:h-28 md:w-36">
            {photo && (
              <Image
                className="size-full object-cover"
                src={photo.small}
                alt=""
                width={photo.width}
                height={photo.height}
                sizes="9rem"
              />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <Link
              className="block truncate text-lg/normal font-semibold after:absolute after:inset-0 hover:underline"
              href={`/homes/${id}`}
            >
              {title}
            </Link>
            <div className="mt-1.5">
              <Label isGood={isNew}>{isNew ? "New" : "Changed"}</Label>
            </div>
            <p className="mt-1.5 truncate text-quiet">{spot}</p>
            <p className="text-quiet">Sent on {timeLabel(submittedAt)}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
