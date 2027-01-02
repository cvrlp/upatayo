"use client";

import type { PlaceResponse, PriceStepsResponse } from "@upatayo/api-client";
import { adviceFor } from "@upatayo/shared";
import { mainButton } from "@upatayo/web-ui";
import { useSearch } from "./search-provider";

interface NoHomesProps {
  prices: PriceStepsResponse;
  place: PlaceResponse | null;
}

export function NoHomes({ prices, place }: NoHomesProps) {
  const { search, change } = useSearch();
  const { title, text, button, changes } = adviceFor(search, prices, place);

  return (
    <div className="col-span-full max-w-136 py-10">
      <h2 className="mb-2 font-display text-3xl/[1.15] font-bold tracking-[-0.025em] [word-spacing:0.07em]">
        {title}
      </h2>
      <p className="mb-6 text-lg/normal text-quiet">{text}</p>
      {button && (
        <button
          type="button"
          className={mainButton}
          onClick={() => change(changes)}
        >
          {button}
        </button>
      )}
    </div>
  );
}
