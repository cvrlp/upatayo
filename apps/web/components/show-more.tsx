"use client";

import { MOST_PAGES } from "@upatayo/shared";
import { quietButton } from "@upatayo/web-ui";
import Link, { useLinkStatus } from "next/link";
import { addressOf, type Search, type SearchPath } from "@/lib/search";

interface ShowMoreProps {
  search: Search;
  path: SearchPath;
}

export function ShowMore({ search, path }: ShowMoreProps) {
  if (search.pages >= MOST_PAGES) {
    return (
      <p className="mt-12 text-center text-lg/normal text-quiet">
        Choose a place or a filter to see other homes.
      </p>
    );
  }
  return (
    <div className="mt-12 text-center">
      <Link
        className={quietButton}
        href={addressOf({ ...search, pages: search.pages + 1 }, path)}
        replace
        scroll={false}
        prefetch={false}
      >
        <Label />
      </Link>
    </div>
  );
}

function Label() {
  const { pending } = useLinkStatus();
  return pending ? "Loading more homes" : "Show more homes";
}
