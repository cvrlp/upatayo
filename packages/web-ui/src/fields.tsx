"use client";

import { Field } from "@base-ui/react/field";
import type { ReactNode } from "react";
import { input } from "./inputs";

interface FieldFrameProps {
  name: string;
  label: string;
  help?: string;
  disabled?: boolean;
  validate?: (value: unknown) => string | null;
  children: ReactNode;
}

export function FieldFrame({
  label,
  help,
  children,
  ...field
}: FieldFrameProps) {
  return (
    <Field.Root {...field} className="grid content-start gap-2">
      <Field.Label className="w-fit font-semibold">{label}</Field.Label>
      {children}
      {help && (
        <Field.Description className="text-[0.9375rem]/normal text-quiet">
          {help}
        </Field.Description>
      )}
      <FieldError />
    </Field.Root>
  );
}

export function FieldError() {
  return <Field.Error className="text-[0.9375rem]/normal text-alert" />;
}

interface TextFieldProps {
  name: string;
  label: string;
  help?: string;
  value: string | null | undefined;
  rows?: number;
  type?: "date";
  validate?: (value: unknown) => string | null;
}

export function TextField({ value, rows, type, ...frame }: TextFieldProps) {
  return (
    <FieldFrame {...frame}>
      {rows ? (
        <Field.Control
          className={`${input} field-sizing-content h-auto py-3.5`}
          style={{ minHeight: `calc(${rows}lh + 1.75rem)` }}
          render={<textarea rows={rows} />}
          defaultValue={value ?? ""}
        />
      ) : (
        <Field.Control
          className={`${input} ${type ? "max-w-56" : ""}`}
          type={type}
          defaultValue={value ?? ""}
        />
      )}
    </FieldFrame>
  );
}
