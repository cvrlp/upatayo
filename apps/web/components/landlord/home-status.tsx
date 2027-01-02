import type { LandlordHomeResponse } from "@upatayo/api-client";
import { quietButton } from "@upatayo/web-ui";
import Link from "next/link";
import { type Ref, useActionState } from "react";
import type { HomeChange } from "@/app/landlord/actions";
import type { Problem } from "@/lib/problem";
import { StateLabel } from "./state-label";

interface State {
  text: string;
  note?: string;
  actions: { change: HomeChange; label: string }[];
}

const rent = { change: "rent", label: "Mark as rented" } as const;
const states: Record<LandlordHomeResponse["status"], State> = {
  DRAFT: {
    text: "Only you can see this home. Send it for approval when it is ready.",
    note: "We sent this home back to you",
    actions: [],
  },
  IN_REVIEW: {
    text: "We are checking this home. To change something, take it back first.",
    actions: [{ change: "takeBack", label: "Take it back" }],
  },
  PUBLISHED: {
    text: "Renters can find this home.",
    actions: [{ change: "pause", label: "Pause" }, rent],
  },
  PAUSED: {
    text: "Renters cannot see this home.",
    actions: [{ change: "show", label: "Show it again" }, rent],
  },
  RENTED: {
    text: "Renters cannot see this home while it is rented.",
    actions: [{ change: "show", label: "List it again" }],
  },
  REMOVED: {
    text: "Renters can no longer see this home, and it cannot be changed.",
    note: "We removed this home",
    actions: [],
  },
};

interface HomeStatusProps {
  ref: Ref<HTMLElement>;
  home: LandlordHomeResponse;
  onChange: (change: HomeChange) => Promise<Problem | null>;
}

export function HomeStatus({ ref, home, onChange }: HomeStatusProps) {
  const { text, note, actions } = states[home.status];
  const [problem, change, changing] = useActionState(
    (_last: Problem | null, form: FormData) =>
      onChange(form.get("change") as HomeChange),
    null,
  );

  return (
    <section
      ref={ref}
      aria-label="Status"
      tabIndex={-1}
      className="mt-4 mb-9 grid justify-items-start gap-4 outline-none"
    >
      <div className="flex flex-wrap items-center gap-x-3.5 gap-y-2">
        <StateLabel status={home.status} />
        <p>{text}</p>
      </div>
      {note && home.adminNote && (
        <div className="max-w-160 rounded-2xl bg-alert-soft px-5 py-4">
          <p className="font-semibold">{note}</p>
          <p className="mt-1 wrap-anywhere whitespace-pre-line">
            {home.adminNote}
          </p>
        </div>
      )}
      {actions.length > 0 && (
        <form action={change} className="flex flex-wrap gap-2.5">
          {home.status === "PUBLISHED" && (
            <Link className={quietButton} href={`/homes/${home.id}`}>
              See it
            </Link>
          )}
          {actions.map(({ change, label }) => (
            <button
              key={change}
              type="submit"
              name="change"
              value={change}
              className={`${quietButton} disabled:opacity-60`}
              disabled={changing}
            >
              {label}
            </button>
          ))}
        </form>
      )}
      <p role="alert" className="text-alert empty:hidden">
        {problem?.message}
      </p>
    </section>
  );
}
