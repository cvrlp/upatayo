"use client";

import { Button } from "@base-ui/react/button";
import { Dialog } from "@base-ui/react/dialog";
import { Form } from "@base-ui/react/form";
import type { Problem } from "@upatayo/api-client";
import {
  alertButton,
  dialogBackdrop,
  dialogPopup,
  dialogTitle,
  mainButton,
  quietButton,
} from "@upatayo/web-ui";
import { TextField } from "@upatayo/web-ui/fields";
import { type RefObject, startTransition, useActionState, useRef } from "react";

interface ReasonDialogProps extends Omit<ReasonFormProps, "onSent"> {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  text: string;
  focusAfter: RefObject<HTMLElement | null>;
}

export function ReasonDialog({
  isOpen,
  onClose,
  title,
  text,
  focusAfter,
  ...form
}: ReasonDialogProps) {
  const isSent = useRef(false);

  function close(sent: boolean) {
    isSent.current = sent;
    onClose();
  }

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={() => close(false)}
      onOpenChangeComplete={(open) => {
        if (!open && isSent.current) focusAfter.current?.focus();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className={dialogBackdrop} />
        <Dialog.Popup
          className={dialogPopup}
          finalFocus={() => !isSent.current}
        >
          <Dialog.Title className={dialogTitle}>{title}</Dialog.Title>
          <Dialog.Description className="mt-2.5 text-lg/normal">
            {text}
          </Dialog.Description>
          <ReasonForm {...form} onSent={() => close(true)} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

interface ReasonFormProps {
  action: string;
  question: string;
  isFinal?: boolean;
  send: (reason: string) => Promise<Problem | null>;
  onSent: () => void;
}

function ReasonForm({
  action,
  question,
  isFinal,
  send,
  onSent,
}: ReasonFormProps) {
  const [problem, submit, sending] = useActionState(
    async (_last: Problem | null, reason: string) => {
      const problem = await send(reason);
      if (!problem) onSent();
      return problem;
    },
    null,
  );

  return (
    <Form<{ reason: string }>
      className="mt-6"
      errors={problem?.errors}
      onFormSubmit={({ reason }) => startTransition(() => submit(reason))}
    >
      <TextField
        name="reason"
        label={question}
        help="The landlord reads this, and we keep it forever. Do not write names, email addresses or ID numbers."
        value=""
        rows={4}
      />
      <div className="mt-6 flex flex-wrap gap-2.5">
        <Button
          type="submit"
          className={`${isFinal ? alertButton : mainButton} aria-disabled:opacity-60`}
          disabled={sending}
          focusableWhenDisabled
        >
          {action}
        </Button>
        <Dialog.Close className={quietButton}>Cancel</Dialog.Close>
      </div>
      <p role="alert" className="mt-4 text-alert empty:hidden">
        {problem?.message}
      </p>
    </Form>
  );
}
