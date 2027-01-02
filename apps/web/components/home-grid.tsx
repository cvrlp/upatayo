"use client";

import type { ReactNode } from "react";
import { useSearch } from "./search-provider";
import { homeGrid, homeGridBesideMap } from "./shapes";

interface HomeGridProps {
  besideMap: boolean;
  children: ReactNode;
}

export function HomeGrid({ besideMap, children }: HomeGridProps) {
  const { loading } = useSearch();
  return (
    <section
      className={`transition-opacity duration-200 aria-busy:opacity-50 aria-busy:delay-300 ${besideMap ? homeGridBesideMap : homeGrid}`}
      aria-label="Homes"
      aria-busy={loading}
    >
      {children}
    </section>
  );
}
