"use client";

import type { ReactNode } from "react";
import { useSearch } from "./search-provider";

export function HomeGrid({ children }: { children: ReactNode }) {
  const { loading } = useSearch();
  return (
    <section
      className="grid min-h-104 grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] content-start gap-x-5.5 gap-y-8 transition-opacity duration-200 aria-busy:opacity-50 aria-busy:delay-300 md:gap-y-9"
      aria-label="Homes"
      aria-busy={loading}
    >
      {children}
    </section>
  );
}
