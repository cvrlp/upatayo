"use client";

import type { PriceStepsResponse } from "@upatayo/api-client";
import { BUDGET, budgetLabel, homesWithin } from "@upatayo/shared";
import { useEffect, useEffectEvent, useRef } from "react";
import { useSearch } from "./search-provider";

const MOST_LARGE_DOTS = 24;

export function BudgetSlider({ prices }: { prices: PriceStepsResponse }) {
  const { search, slideTo } = useSearch();
  const { budget } = search;
  const label = budgetLabel(budget);
  const anyBudget = budget >= BUDGET.max;
  const homes = homesWithin(prices, budget);
  const input = useRef<HTMLInputElement>(null);

  const keepEarlyMove = useEffectEvent(() => {
    const moved = input.current?.valueAsNumber;
    if (moved && moved !== budget) slideTo(moved);
  });
  useEffect(() => keepEarlyMove(), []);

  return (
    <section>
      <h1 className="font-display text-[clamp(1.875rem,11.1vw,4rem)] leading-none font-bold tracking-[-0.045em] text-balance tabular-nums [word-spacing:0.08em] md:text-[min(7.1vw,6.5rem)]">
        <span className="inline-block whitespace-nowrap">
          {anyBudget ? "Homes at" : "Homes up to"}
        </span>{" "}
        <span className="inline-block whitespace-nowrap">
          {anyBudget ? label : `${label} a month`}
        </span>
      </h1>
      <div className="relative mt-[clamp(1rem,2.6vw,2.125rem)] h-21">
        <div className="absolute inset-x-0 top-10 h-1 rounded-xs bg-line" />
        <div className="absolute inset-x-5.5 top-10 h-1" aria-hidden>
          <div
            className="absolute inset-y-0 -left-5.5 rounded-xs bg-accent"
            style={{ right: `${100 - along(budget)}%` }}
          />
          {prices.steps.map(({ monthlyTotalCentavos }) => (
            <Dot
              key={monthlyTotalCentavos}
              pesos={monthlyTotalCentavos / 100}
              within={monthlyTotalCentavos <= budget * 100}
              small={prices.steps.length > MOST_LARGE_DOTS}
            />
          ))}
        </div>
        <input
          ref={input}
          type="range"
          className="absolute inset-0 size-full cursor-grab appearance-none bg-transparent outline-none active:cursor-grabbing thumb:size-11 thumb:appearance-none thumb:rounded-full thumb:border-0 thumb:bg-accent thumb:bg-radial thumb:from-white thumb:from-[6px] thumb:to-transparent thumb:to-[6.5px] thumb:shadow-[0_4px_14px_rgb(0_0_0/0.25)] thumb:transition-[scale] thumb:duration-180 focus-visible:thumb:outline-3 focus-visible:thumb:outline-offset-3 focus-visible:thumb:outline-black active:thumb:scale-114 thumb:motion-reduce:transition-none"
          aria-label="What you can pay each month"
          aria-valuetext={anyBudget ? label : `${label} a month`}
          autoComplete="off"
          min={BUDGET.min}
          max={BUDGET.max}
          step={BUDGET.step}
          value={budget}
          onChange={(event) => slideTo(event.target.valueAsNumber)}
        />
      </div>
      <div className="flex justify-between gap-4 text-[0.9375rem]/normal text-quiet">
        <strong aria-live="polite">
          {homes === 1 ? "1 home" : `${homes} homes`}
        </strong>
        <span>Service fee included</span>
      </div>
    </section>
  );
}

interface DotProps {
  pesos: number;
  within: boolean;
  small: boolean;
}

function Dot({ pesos, within, small }: DotProps) {
  const size = small ? "size-2" : "size-3.5";
  const color = within
    ? "bg-accent"
    : small
      ? "bg-line-dark"
      : "bg-white inset-ring-[2.5px] inset-ring-line-dark";

  return (
    <i
      className={`absolute top-1/2 -translate-1/2 rounded-full transition duration-200 motion-reduce:transition-none ${size} ${color}`}
      style={{ left: `${along(pesos)}%` }}
    />
  );
}

function along(pesos: number) {
  return ((pesos - BUDGET.min) / (BUDGET.max - BUDGET.min)) * 100;
}
