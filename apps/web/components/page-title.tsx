import type { ReactNode } from "react";

export function PageTitle({ children }: { children: ReactNode }) {
  return <h1 className="mb-2 text-[2.5rem]/[1.2] font-bold">{children}</h1>;
}
