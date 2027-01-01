"use client";

import { quietButton } from "@upatayo/web-ui";
import Link, { useLinkStatus } from "next/link";
import { addressOf, MOST_PAGES, type Search } from "@/lib/search";

export function ShowMore({ search }: { search: Search }) {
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
        href={addressOf({ ...search, pages: search.pages + 1 })}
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
