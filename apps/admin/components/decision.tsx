"use client";

import type { Problem } from "@upatayo/api-client";
import { mainButton, quietButton } from "@upatayo/web-ui";
import Link from "next/link";
import { type ReactNode, useActionState, useRef, useState } from "react";
import { ReasonDialog } from "./reason-dialog";

interface Refusal {
  action: string;
  title: string;
  text: string;
  question: string;
  isPossible: boolean;
  isFinal?: boolean;
  send: (reason: string) => Promise<Problem | null>;
}

interface DecisionProps {
  label: ReactNode;
  approve?: () => Promise<Problem | null>;
  next?: { href: string; label: string; isMain?: boolean };
  refusals: Refusal[];
  children: ReactNode;
}

export function Decision({
  label,
  approve,
  next,
  refusals,
  children,
}: DecisionProps) {
  const section = useRef<HTMLElement>(null);
  const [asked, setAsked] = useState<string | null>(null);
  const [problem, submit, approving] = useActionState(
    async (): Promise<Problem | null> => {
      const problem = (await approve?.()) ?? null;
      if (!problem) section.current?.focus();
      return problem;
    },
    null,
  );

  return (
    <section
      ref={section}
      aria-label="Status"
      tabIndex={-1}
      className="grid justify-items-start gap-3.5 outline-none lg:sticky lg:top-26"
    >
      {label}
      {children}
      <div className="mt-2.5 flex flex-wrap gap-2.5">
        {approve && (
          <form action={submit}>
            <button
              type="submit"
              className={`${mainButton} disabled:opacity-60`}
              disabled={approving}
            >
              Approve
            </button>
          </form>
        )}
        {next && (
          <Link
            className={next.isMain ? mainButton : quietButton}
            href={next.href}
          >
            {next.label}
          </Link>
        )}
        {refusals.map(
          ({ action, isPossible }) =>
            isPossible && (
              <button
                key={action}
                type="button"
                className={quietButton}
                onClick={() => setAsked(action)}
              >
                {action}
              </button>
            ),
        )}
      </div>
      <p role="alert" className="text-alert empty:hidden">
        {problem?.message}
      </p>
      {refusals.map(({ isPossible, ...refusal }) => (
        <ReasonDialog
          key={refusal.action}
          isOpen={asked === refusal.action}
          onClose={() => setAsked(null)}
          focusAfter={section}
          {...refusal}
        />
      ))}
    </section>
  );
}
