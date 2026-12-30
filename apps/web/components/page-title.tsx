import type { ReactNode } from "react";

export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="mb-6 max-w-[16ch] font-display text-[clamp(2.25rem,6.5vw,5.5rem)]/[1.04] font-bold tracking-[-0.04em] text-balance [word-spacing:0.08em]">
      {children}
    </h1>
  );
}
