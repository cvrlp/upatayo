"use client";

import { mainButton } from "@upatayo/web-ui";
import Link from "next/link";
import { addressOf, type SearchPath } from "@/lib/search";
import { useSearch } from "./search-provider";

interface SwitchViewProps {
  to: SearchPath;
  className?: string;
}

export function SwitchView({ to, className = "" }: SwitchViewProps) {
  const { search } = useSearch();

  return (
    <Link
      className={`shadow-[0_4px_16px_rgb(0_0_0/0.25)] ${mainButton} ${className}`}
      href={addressOf({ ...search, pages: 1 }, to)}
    >
      {to === "/map" ? "Show map" : "Show list"}
    </Link>
  );
}
