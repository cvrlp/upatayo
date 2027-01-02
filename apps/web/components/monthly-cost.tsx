"use client";

import { peso } from "@upatayo/shared";
import { useState } from "react";

interface MonthlyCostProps {
  rent: number;
  serviceFee: number;
  total: number;
}

export function MonthlyCost({ rent, serviceFee, total }: MonthlyCostProps) {
  const [inCash, setInCash] = useState(false);

  return (
    <section
      className="rounded-[1.75rem] bg-white p-6.5 shadow-[0_14px_44px_rgb(0_0_0/0.1)] ring-1 ring-line lg:sticky lg:top-26"
      aria-label="Monthly cost"
    >
      <p className="text-[1.0625rem]/none" aria-live="polite">
        <strong className="mr-1 font-display text-[2.625rem] font-bold tracking-[-0.045em] tabular-nums">
          {peso(inCash ? rent : total)}
        </strong>{" "}
        a month
      </p>
      <fieldset className="relative mt-5 mb-4 grid grid-cols-2 rounded-full bg-soft p-1">
        <legend className="sr-only">How you pay rent</legend>
        <span
          className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-white shadow-[0_1px_5px_rgb(0_0_0/0.16)] transition-transform duration-300 motion-reduce:transition-none ${inCash ? "translate-x-full" : ""}`}
        />
        <Way
          label="Pay online"
          chosen={!inCash}
          onChoose={() => setInCash(false)}
        />
        <Way
          label="Pay in cash"
          chosen={inCash}
          onChoose={() => setInCash(true)}
        />
      </fieldset>
      <dl className="grid gap-1.75">
        <Amount label="Rent" amount={peso(rent)} />
        <Amount
          label="Service fee"
          amount={inCash ? "None" : peso(serviceFee)}
        />
      </dl>
      <p className="mt-5 text-center text-[0.9375rem]/normal text-quiet">
        You only pay after you sign a lease.
      </p>
    </section>
  );
}

interface WayProps {
  label: string;
  chosen: boolean;
  onChoose: () => void;
}

function Way({ label, chosen, onChoose }: WayProps) {
  return (
    <label className="relative grid h-11 cursor-pointer place-items-center rounded-full font-semibold has-focus-visible:outline-3 has-focus-visible:outline-black">
      <input
        type="radio"
        name="way"
        className="sr-only"
        checked={chosen}
        onChange={onChoose}
      />
      {label}
    </label>
  );
}

function Amount({ label, amount }: { label: string; amount: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-quiet">{label}</dt>
      <dd className="tabular-nums">{amount}</dd>
    </div>
  );
}
