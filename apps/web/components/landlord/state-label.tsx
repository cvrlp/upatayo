import type { LandlordHomeCard } from "@upatayo/api-client";

const labels: Record<LandlordHomeCard["status"], string> = {
  DRAFT: "Draft",
  IN_REVIEW: "Waiting for approval",
  PUBLISHED: "Live",
  PAUSED: "Paused",
  RENTED: "Rented",
  REMOVED: "Removed",
};

export function StateLabel({ status }: Pick<LandlordHomeCard, "status">) {
  const color =
    status === "PUBLISHED" ? "bg-accent-soft text-accent" : "bg-soft";

  return (
    <span
      className={`inline-block rounded-full px-3 py-1 text-sm/[1.4] font-semibold whitespace-nowrap ${color}`}
    >
      {labels[status]}
    </span>
  );
}
