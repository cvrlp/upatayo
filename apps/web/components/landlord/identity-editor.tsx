"use client";

import { Button } from "@base-ui/react/button";
import type {
  LandlordMembership,
  Problem,
  VerificationResponse,
} from "@upatayo/api-client";
import { IdentityLabel, mainButton } from "@upatayo/web-ui";
import { useActionState, useRef, useState } from "react";
import { deleteIdentityDocument, sendIdentity } from "@/app/landlord/actions";
import { noAnswer } from "@/lib/no-answer";
import { sendFile } from "@/lib/send-file";
import { createUploadList } from "@/lib/upload-list";
import { FileEditor } from "./file-editor";
import { Section } from "./section";
import { StatusSection } from "./status-section";
import { useFocusOnMistake } from "./use-focus-on-mistake";

const texts = {
  NOT_SENT: "We need your ID before you can send a home for approval.",
  WAITING:
    "We are checking your ID. You cannot change the files now, but you can already send homes for approval.",
  VERIFIED: "We approved your ID. There is nothing more to do.",
  RETURNED: "Change your files, then send your ID again.",
};

interface IdentityEditorProps {
  account: LandlordMembership;
  verification: VerificationResponse;
}

export function IdentityEditor({ account, verification }: IdentityEditorProps) {
  const { accountId, role } = account;
  const { status, reason, documents } = verification;
  const isOpen = status === "NOT_SENT" || status === "RETURNED";
  const locked = !isOpen || role !== "OWNER";

  const [files] = useState(() =>
    createUploadList(
      documents,
      {
        send: (file, onProgress) =>
          sendFile(
            `/api/uploads/landlords/${accountId}/identity`,
            file,
            onProgress,
          ),
        remove: (id) => deleteIdentityDocument(accountId, id),
      },
      { name: "file", most: 2 },
    ),
  );
  const form = useRef<HTMLFormElement>(null);
  const statusSection = useRef<HTMLElement>(null);
  const [problem, send, sending] = useActionState(async () => {
    const unfinished = files.unfinished();
    const problem: Problem | null = unfinished
      ? { errors: { documents: unfinished } }
      : await sendIdentity(accountId).catch(() => noAnswer);
    if (!problem) statusSection.current?.focus();
    if (problem?.errors?.documents) files.report(problem.errors.documents);
    return problem;
  }, null);
  useFocusOnMistake(form, problem);

  return (
    <>
      <StatusSection
        ref={statusSection}
        label={<IdentityLabel status={status} />}
        text={
          isOpen && locked
            ? "Ask the owner of this landlord account to send their ID."
            : texts[status]
        }
        note={
          reason
            ? { title: "We sent your ID back to you", text: reason }
            : undefined
        }
      />
      {(!locked || documents.length > 0) && (
        <form ref={form} action={send}>
          <Section
            title="Your files"
            help="Use a passport, a driver's license, a national ID or another ID from the government. Add the front, and the back if there is one. Make sure that we can read every word."
          >
            <FileEditor list={files} locked={locked} />
            {!locked && (
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                <Button
                  type="submit"
                  className={`${mainButton} aria-disabled:opacity-60`}
                  disabled={sending}
                  focusableWhenDisabled
                >
                  Send your ID
                </Button>
                <p role="alert" className="text-alert empty:hidden">
                  {problem?.message}
                </p>
              </div>
            )}
          </Section>
        </form>
      )}
    </>
  );
}
