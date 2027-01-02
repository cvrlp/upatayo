import Link from "next/link";
import type { ReactNode } from "react";

interface BackLinkProps {
  href: string;
  children: ReactNode;
}

export function BackLink({ href, children }: BackLinkProps) {
  return (
    <Link
      className="-ml-3.5 inline-flex min-h-11 items-center gap-2 rounded-full px-3.5 font-semibold hover:bg-soft"
      href={href}
    >
      <BackIcon />
      {children}
    </Link>
  );
}

export function BackIcon() {
  return (
    <svg
      aria-hidden="true"
      className="w-5 fill-none stroke-black stroke-[2.2]"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 20 20"
    >
      <path d="M12.5 4 6.5 10l6 6" />
    </svg>
  );
}
