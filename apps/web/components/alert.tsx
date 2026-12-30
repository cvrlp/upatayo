import type { ReactNode } from "react";

export function Alert({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="my-4 text-alert">
      {children}
    </p>
  );
}
