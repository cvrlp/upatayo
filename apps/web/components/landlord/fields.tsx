"use client";

import { Field } from "@base-ui/react/field";
import { Fieldset } from "@base-ui/react/fieldset";
import { NumberField } from "@base-ui/react/number-field";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import type { ReactNode } from "react";
import { field } from "../panel";

export const input = `${field} disabled:bg-soft data-invalid:border-alert data-invalid:ring-1 data-invalid:ring-alert`;

const numberInput = `${input} tabular-nums`;
const stepper =
  "grid size-11 flex-none cursor-pointer place-items-center rounded-full bg-soft hover:bg-soft-dark data-disabled:cursor-default data-disabled:opacity-40 data-disabled:hover:bg-soft";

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

interface AmountFieldProps {
  name: string;
  label: string;
  help?: string;
  value: number | null | undefined;
  before?: string;
  after?: string;
  decimals: number;
  onChange?: (value: number | null) => void;
}

export function AmountField({
  value,
  before,
  after,
  decimals,
  onChange,
  ...frame
}: AmountFieldProps) {
  return (
    <FieldFrame {...frame}>
      <NumberField.Root
        defaultValue={value ?? undefined}
        min={0}
        format={{ maximumFractionDigits: decimals }}
        onValueChange={onChange}
      >
        <NumberField.Group className="relative w-56 max-w-full">
          {before && (
            <span className="absolute inset-y-0 left-4.5 grid place-items-center text-quiet">
              {before}
            </span>
          )}
          <NumberField.Input
            className={`${numberInput} ${before ? "pl-9" : ""} ${after ? "pr-26" : ""}`}
          />
          {after && (
            <span className="pointer-events-none absolute inset-y-0 right-4.5 grid place-items-center text-quiet">
              {after}
            </span>
          )}
        </NumberField.Group>
      </NumberField.Root>
    </FieldFrame>
  );
}

interface CountFieldProps {
  name: string;
  label: string;
  help?: string;
  value: number | null | undefined;
  unit: string;
  min?: number;
  max: number;
}

export function CountField({
  value,
  unit,
  min = 0,
  max,
  ...frame
}: CountFieldProps) {
  return (
    <FieldFrame {...frame}>
      <NumberField.Root defaultValue={value ?? undefined} min={min} max={max}>
        <NumberField.Group className="flex items-center gap-2">
          <NumberField.Decrement
            className={stepper}
            aria-label={`Fewer ${unit}`}
          >
            <StepIcon path="M4 9h10" />
          </NumberField.Decrement>
          <NumberField.Input
            className={`${numberInput} w-16! px-2! text-center`}
          />
          <NumberField.Increment
            className={stepper}
            aria-label={`More ${unit}`}
          >
            <StepIcon path="M4 9h10M9 4v10" />
          </NumberField.Increment>
        </NumberField.Group>
      </NumberField.Root>
    </FieldFrame>
  );
}

function StepIcon({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      className="w-4.5 fill-none stroke-black stroke-2"
      strokeLinecap="round"
      viewBox="0 0 18 18"
    >
      <path d={path} />
    </svg>
  );
}

interface ChoiceFieldProps<Value> {
  name: string;
  label: string;
  value: Value | null | undefined;
  choices: { value: Value; label: string }[];
}

export function ChoiceField<Value extends string | boolean>({
  name,
  label,
  value,
  choices,
}: ChoiceFieldProps<Value>) {
  return (
    <Field.Root name={name} className="grid gap-2">
      <Fieldset.Root
        className="flex flex-wrap gap-2.5"
        render={<RadioGroup<Value | null> defaultValue={value ?? null} />}
      >
        <Fieldset.Legend className="mb-2 w-full font-semibold">
          {label}
        </Fieldset.Legend>
        {choices.map((choice) => (
          <Field.Item key={choice.label}>
            <Field.Label className="flex h-13 cursor-pointer items-center gap-2.5 rounded-full pr-5.5 pl-4.5 ring-1 ring-[#8a8a8a] transition-colors hover:bg-soft has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-black has-data-checked:bg-accent-soft has-data-checked:ring-2 has-data-checked:ring-accent has-data-disabled:cursor-default not-has-data-checked:has-data-disabled:bg-soft">
              <Radio.Root
                value={choice.value}
                className="grid size-5 place-items-center rounded-full ring-2 ring-[#8a8a8a] outline-none ring-inset data-checked:bg-accent data-checked:ring-accent"
              >
                <Radio.Indicator className="size-2 rounded-full bg-white" />
              </Radio.Root>
              {choice.label}
            </Field.Label>
          </Field.Item>
        ))}
      </Fieldset.Root>
      <FieldError />
    </Field.Root>
  );
}
