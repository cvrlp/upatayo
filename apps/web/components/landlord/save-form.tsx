"use client";

import { Button } from "@base-ui/react/button";
import { Fieldset } from "@base-ui/react/fieldset";
import { Form } from "@base-ui/react/form";
import type { Problem } from "@upatayo/api-client";
import { mainButton, quietButton } from "@upatayo/web-ui";
import {
  Fragment,
  type ReactNode,
  startTransition,
  useActionState,
  useEffect,
  useRef,
} from "react";
import { noAnswer } from "@/lib/no-answer";
import { useFocusOnMistake } from "./use-focus-on-mistake";
import { useLeaveWarning } from "./use-leave-warning";

interface SaveFormProps<Values> {
  save: (values: Values) => Promise<Problem | null>;
  maySave?: (values: Values) => Promise<boolean>;
  send?: () => Promise<Problem | null>;
  label: string;
  links?: Record<string, ReactNode>;
  locked?: boolean;
  buttonStaysInView?: boolean;
  children: ReactNode;
}

interface Request<Values> {
  values: Values;
  isSending: boolean;
}

interface Result {
  problem: Problem | null;
  savedAt: Date | null;
}

const SEND = "send";
const time = new Intl.DateTimeFormat("en-PH", { timeStyle: "short" });

export function SaveForm<Values extends Form.Values>({
  save,
  maySave,
  send,
  label,
  links = {},
  locked = false,
  buttonStaysInView,
  children,
}: SaveFormProps<Values>) {
  const form = useRef<HTMLFormElement>(null);
  const markSaved = useUnsavedWarning(form, locked);
  const [{ problem, savedAt }, submit, saving] = useActionState(
    async (_last: Result, request: Request<Values>): Promise<Result> => {
      const content = contentOf(form.current);
      const problem = await save(request.values).catch(() => noAnswer);
      if (problem) return { problem, savedAt: null };
      markSaved(content);
      const isSent = request.isSending && send;
      return {
        problem: isSent ? await send().catch(() => noAnswer) : null,
        savedAt: new Date(),
      };
    },
    { problem: null, savedAt: null },
  );
  useFocusOnMistake(form, problem);

  async function start(values: Values, event: Event) {
    const { submitter } = event as SubmitEvent;
    const isSending = submitter?.getAttribute("value") === SEND;
    if (maySave && !(await maySave(values))) return;
    startTransition(() => submit({ values, isSending }));
  }

  return (
    <Form<Values>
      ref={form}
      errors={problem?.errors}
      onFormSubmit={(values, { event }) => start(values, event)}
    >
      <Fieldset.Root className="min-w-0" disabled={locked}>
        {children}
      </Fieldset.Root>
      {!locked && (
        <div
          className={`flex flex-wrap items-center gap-x-5 gap-y-2 ${buttonStaysInView ? "sticky bottom-16 z-5 border-t border-line bg-white py-3.5 md:bottom-0 lg:pl-82" : "mt-7"}`}
        >
          <div className="flex gap-2.5">
            <Button
              type="submit"
              className={`${send ? quietButton : mainButton} aria-disabled:opacity-60`}
              disabled={saving}
              focusableWhenDisabled
            >
              {label}
            </Button>
            {send && (
              <Button
                type="submit"
                value={SEND}
                className={`${mainButton} aria-disabled:opacity-60`}
                disabled={saving}
                focusableWhenDisabled
              >
                Send for approval
              </Button>
            )}
          </div>
          <p role="status" className="text-quiet">
            {savedAt && !saving && `Saved at ${time.format(savedAt)}.`}
          </p>
          <p role="alert" className="text-alert">
            {problem && (
              <Message
                problem={problem}
                isSaved={savedAt !== null}
                links={links}
              />
            )}
          </p>
        </div>
      )}
    </Form>
  );
}

interface MessageProps {
  problem: Problem;
  isSaved: boolean;
  links: Record<string, ReactNode>;
}

function Message({ problem, isSaved, links }: MessageProps) {
  const { message, errors = {} } = problem;
  if (message) return message;
  const elsewhere = Object.keys(links).filter((name) => errors[name]);
  const isOnlyElsewhere =
    elsewhere.length > 0 && elsewhere.length === Object.keys(errors).length;

  return (
    <>
      {!isOnlyElsewhere &&
        (isSaved
          ? "Check the parts in red, then send it again."
          : "Check the fields in red, then save.")}
      {elsewhere.map((name) => (
        <Fragment key={name}>
          {" "}
          {errors[name]} {links[name]}
        </Fragment>
      ))}
    </>
  );
}

function useUnsavedWarning(
  form: React.RefObject<HTMLFormElement | null>,
  locked: boolean,
) {
  const saved = useRef<string>(null);
  useLeaveWarning(() => !locked && contentOf(form.current) !== saved.current);

  useEffect(() => {
    if (!locked) saved.current ??= contentOf(form.current);
  }, [form, locked]);

  return (content: string) => {
    saved.current = content;
  };
}

function contentOf(form: HTMLFormElement | null) {
  return JSON.stringify(form && [...new FormData(form)]);
}
