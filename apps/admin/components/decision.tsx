"use client";

import type { AdminHomeResponse, Problem } from "@upatayo/api-client";
import { mainButton, quietButton, StateLabel } from "@upatayo/web-ui";
import Link from "next/link";
import { type ReactNode, useActionState, useRef, useState } from "react";
import { approveHome, removeHome, returnHome } from "@/app/homes/actions";
import { ReasonDialog } from "./reason-dialog";

interface DecisionProps {
  id: string;
  revision: number;
  status: AdminHomeResponse["home"]["status"];
  children: ReactNode;
}

export function Decision({ id, revision, status, children }: DecisionProps) {
  const section = useRef<HTMLElement>(null);
  const [asked, setAsked] = useState<"return" | "remove" | null>(null);
  const isWaiting = status === "IN_REVIEW";
  const [problem, approve, approving] = useActionState(
    async (): Promise<Problem | null> => {
      const problem = await approveHome(id, revision);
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
      <StateLabel status={status} />
      {children}
      <div className="mt-2.5 flex flex-wrap gap-2.5">
        {isWaiting ? (
          <>
            <form action={approve}>
              <button
                type="submit"
                className={`${mainButton} disabled:opacity-60`}
                disabled={approving}
              >
                Approve
              </button>
            </form>
            <button
              type="button"
              className={quietButton}
              onClick={() => setAsked("return")}
            >
              Send back
            </button>
          </>
        ) : (
          <Link className={quietButton} href="/reviews">
            See waiting homes
          </Link>
        )}
        {status !== "REMOVED" && (
          <button
            type="button"
            className={quietButton}
            onClick={() => setAsked("remove")}
          >
            Remove
          </button>
        )}
      </div>
      <p role="alert" className="text-alert empty:hidden">
        {problem?.message}
      </p>
      <ReasonDialog
        isOpen={asked === "return"}
        onClose={() => setAsked(null)}
        action="Send back"
        title="Send this home back?"
        text="The landlord can change it and send it again."
        question="What should they change?"
        send={(reason) => returnHome(id, revision, reason)}
        focusAfter={section}
      />
      <ReasonDialog
        isOpen={asked === "remove"}
        onClose={() => setAsked(null)}
        action="Remove"
        title="Remove this home?"
        text="Renters can no longer see it, and the landlord can no longer change it. You cannot undo this."
        question="What is wrong with it?"
        send={(reason) => removeHome(id, reason)}
        focusAfter={section}
        isFinal
      />
    </section>
  );
}
