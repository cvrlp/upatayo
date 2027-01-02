import type { LandlordHomeCard } from "@upatayo/api-client";
import { peso } from "@upatayo/shared";
import { StateLabel } from "@upatayo/web-ui";
import Image from "next/image";
import Link from "next/link";
import { HouseIcon } from "../icons";

export function HomeList({ homes }: { homes: LandlordHomeCard[] }) {
  return (
    <ul className="max-w-220 border-t border-line">
      {homes.map((home) => (
        <li
          key={home.id}
          className="relative flex items-center gap-4.5 border-b border-line py-4.5 md:gap-6"
        >
          <Photo photo={home.photo} />
          <div className="min-w-0 flex-1">
            <Link
              className="block truncate text-lg/normal font-semibold after:absolute after:inset-0 hover:underline"
              href={`/landlord/homes/${home.id}`}
            >
              {home.title ?? "Home without a title"}
            </Link>
            <div className="mt-1.5">
              <StateLabel status={home.status} />
            </div>
            <p className="mt-1.5 truncate text-quiet">
              {home.spot ?? "No address yet"}
            </p>
            <p className="text-quiet">
              {home.rentCentavos
                ? `${peso(home.rentCentavos)} a month`
                : "No rent yet"}
            </p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function Photo({ photo }: Pick<LandlordHomeCard, "photo">) {
  return (
    <div className="grid size-26 flex-none place-items-center overflow-hidden rounded-2xl bg-soft md:h-28 md:w-36">
      {photo ? (
        <Image
          className="size-full object-cover"
          src={photo.small}
          alt=""
          width={photo.width}
          height={photo.height}
          sizes="9rem"
        />
      ) : (
        <HouseIcon className="w-8 fill-none stroke-line-dark stroke-[1.6]" />
      )}
    </div>
  );
}
