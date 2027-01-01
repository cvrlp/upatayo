"use client";

import type { ReactNode } from "react";
import { useSearch } from "./search-provider";
import { homeGrid } from "./shapes";

export function HomeGrid({ children }: { children: ReactNode }) {
  const { loading } = useSearch();
  return (
    <section
      className={`transition-opacity duration-200 aria-busy:opacity-50 aria-busy:delay-300 ${homeGrid}`}
      aria-label="Homes"
      aria-busy={loading}
    >
      {children}
    </section>
  );
}
