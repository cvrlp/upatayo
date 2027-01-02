"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

const pagesWithHomes = ["/", "/map", "/saved"];

export function BackToHomes() {
  const router = useRouter();

  return (
    <div className="max-md:absolute max-md:top-3.5 max-md:left-4 max-md:z-10 md:pt-2 md:pb-3.5">
      <Link
        className="inline-flex min-h-11 items-center gap-2 rounded-full font-semibold max-md:size-11.5 max-md:justify-center max-md:bg-white max-md:shadow-[0_2px_8px_rgb(0_0_0/0.18)] md:-ml-3.5 md:px-3.5 md:hover:bg-soft"
        href="/"
        onNavigate={(event) => {
          if (!cameFromHomes()) return;
          event.preventDefault();
          router.back();
        }}
      >
        <svg
          aria-hidden="true"
          className="w-5 fill-none stroke-black stroke-[2.2]"
          strokeLinecap="round"
          strokeLinejoin="round"
          viewBox="0 0 20 20"
        >
          <path d="M12.5 4 6.5 10l6 6" />
        </svg>
        <span className="max-md:sr-only">Back to homes</span>
      </Link>
    </div>
  );
}

function cameFromHomes() {
  const { navigation } = window;
  const here = navigation?.currentEntry?.index ?? 0;
  const previous = navigation?.entries()[here - 1]?.url;
  return previous ? pagesWithHomes.includes(new URL(previous).pathname) : false;
}
