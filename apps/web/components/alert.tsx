import type { ReactNode } from "react";

export function Alert({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="mb-6 w-fit rounded-2xl bg-alert-soft px-5 py-3.5 text-lg/normal text-alert"
    >
      {children}
    </p>
  );
}
