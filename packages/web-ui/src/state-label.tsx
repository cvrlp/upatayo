import type { ReactNode } from "react";

const labels = {
  DRAFT: "Draft",
  IN_REVIEW: "Waiting for approval",
  PUBLISHED: "Live",
  PAUSED: "Paused",
  RENTED: "Rented",
  REMOVED: "Removed",
};

export function StateLabel({ status }: { status: keyof typeof labels }) {
  return <Label isGood={status === "PUBLISHED"}>{labels[status]}</Label>;
}

interface LabelProps {
  isGood?: boolean;
  children: ReactNode;
}

export function Label({ isGood, children }: LabelProps) {
  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-sm/[1.4] font-semibold whitespace-nowrap ${isGood ? "bg-accent-soft text-accent" : "bg-soft"}`}
    >
      {children}
    </span>
  );
}
