"use client";

import { Button } from "@base-ui/react/button";
import { Form } from "@base-ui/react/form";
import { mainButton } from "@upatayo/web-ui";
import {
  type ReactNode,
  startTransition,
  useActionState,
  useEffect,
  useRef,
} from "react";
import type { Problem } from "@/lib/problem";

interface SaveFormProps<Values> {
  save: (values: Values) => Promise<Problem | null>;
  label: string;
  buttonStaysInView?: boolean;
  children: ReactNode;
}

interface Result {
  problem: Problem | null;
  savedAt: Date | null;
}

const noAnswer: Problem = {
  message: "This could not be saved. Check your connection and try again.",
};
const time = new Intl.DateTimeFormat("en-PH", { timeStyle: "short" });

export function SaveForm<Values extends Form.Values>({
  save,
  label,
  buttonStaysInView,
  children,
}: SaveFormProps<Values>) {
  const form = useRef<HTMLFormElement>(null);
  const markSaved = useUnsavedWarning(form);
  const [{ problem, savedAt }, submit, saving] = useActionState(
    async (_last: Result, values: Values): Promise<Result> => {
      const content = contentOf(form.current);
      const problem = await save(values).catch(() => noAnswer);
      if (problem) return { problem, savedAt: null };
      markSaved(content);
      return { problem, savedAt: new Date() };
    },
    { problem: null, savedAt: null },
  );

  return (
    <Form<Values>
      ref={form}
      errors={problem?.errors}
      onFormSubmit={(values) => startTransition(() => submit(values))}
    >
      {children}
      <div
        className={`flex flex-wrap items-center gap-x-5 gap-y-2 ${buttonStaysInView ? "sticky bottom-16 z-5 border-t border-line bg-white py-3.5 md:bottom-0 lg:pl-82" : "mt-7"}`}
      >
        <Button
          type="submit"
          className={`${mainButton} aria-disabled:opacity-60`}
          disabled={saving}
          focusableWhenDisabled
        >
          {label}
        </Button>
        <p role="status" className="text-quiet">
          {savedAt && !saving && `Saved at ${time.format(savedAt)}.`}
        </p>
        <p role="alert" className="text-alert">
          {messageOf(problem)}
        </p>
      </div>
    </Form>
  );
}

function messageOf(problem: Problem | null) {
  return problem?.message ?? (problem && "Check the fields in red, then save.");
}

function useUnsavedWarning(form: React.RefObject<HTMLFormElement | null>) {
  const saved = useRef<string>(null);

  useEffect(() => {
    saved.current ??= contentOf(form.current);
    const askFirst = (event: BeforeUnloadEvent) => {
      if (contentOf(form.current) !== saved.current) event.preventDefault();
    };
    window.addEventListener("beforeunload", askFirst);
    return () => window.removeEventListener("beforeunload", askFirst);
  }, [form]);

  return (content: string) => {
    saved.current = content;
  };
}

function contentOf(form: HTMLFormElement | null) {
  return JSON.stringify(form && [...new FormData(form)]);
}
