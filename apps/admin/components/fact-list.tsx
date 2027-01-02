import type { Fact } from "@/lib/changes";

export function FactList({ facts }: { facts: Fact[] }) {
  return (
    <dl className="grid grid-cols-1 gap-4.5 text-[1.0625rem]/[1.6]">
      {facts.map(({ label, value, before }) => (
        <div
          key={label}
          className="grid grid-cols-1 gap-x-6 sm:grid-cols-[9.5rem_minmax(0,1fr)]"
        >
          <dt className="text-quiet">{label}</dt>
          <dd className="max-w-[62ch] wrap-anywhere whitespace-pre-line">
            {value ?? "Not filled in"}
            {before !== undefined && (
              <p className="mt-2 w-fit rounded-2xl bg-accent-soft px-4 py-2.5">
                Before: {before ?? "not filled in"}
              </p>
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
