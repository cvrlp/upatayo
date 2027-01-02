"use client";

import type { HomeCard } from "@upatayo/api-client";
import { homeSummary, peso } from "@upatayo/shared";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

interface ChosenHomeProps {
  id: string;
  onClose: () => void;
}

export function ChosenHome({ id, onClose }: ChosenHomeProps) {
  const [home, setHome] = useState<HomeCard | "failed" | null>(null);

  useEffect(() => {
    const request = new AbortController();
    loadHome(id, request.signal).then((found) => {
      if (!request.signal.aborted) setHome(found ?? "failed");
    });
    return () => request.abort();
  }, [id]);

  return (
    <section
      className="relative min-h-29 w-full max-w-100 rounded-[1.375rem] bg-white p-2.5 shadow-[0_8px_30px_rgb(0_0_0/0.22)]"
      aria-label="Chosen home"
      aria-busy={home === null}
    >
      {home === "failed" && (
        <p className="py-8 pr-12 pl-3 text-quiet">
          This home could not be opened. Please try again.
        </p>
      )}
      {home && home !== "failed" && <Card home={home} />}
      <button
        type="button"
        className="absolute top-2 right-2 grid size-9 cursor-pointer place-items-center rounded-full hover:bg-soft"
        aria-label="Close"
        onClick={onClose}
      >
        <svg
          aria-hidden="true"
          className="w-3.5 stroke-black stroke-2"
          strokeLinecap="round"
          viewBox="0 0 14 14"
        >
          <path d="m2 2 10 10M12 2 2 12" />
        </svg>
      </button>
    </section>
  );
}

function Card({ home }: { home: HomeCard }) {
  const photo = home.photos[0];

  return (
    <Link className="flex items-center gap-3.5" href={`/homes/${home.id}`}>
      <div className="h-24 w-28 flex-none overflow-hidden rounded-2xl bg-soft">
        {photo && (
          <Image
            src={photo.large}
            width={photo.width}
            height={photo.height}
            alt=""
            className="size-full object-cover"
            sizes="9rem"
          />
        )}
      </div>
      <div className="min-w-0 pr-8">
        <h2 className="truncate font-semibold">{home.spot}</h2>
        <p className="text-[0.9375rem]/snug text-quiet">{homeSummary(home)}</p>
        <p className="mt-0.5">
          <strong>{peso(home.monthlyTotalCentavos)}</strong> a month
        </p>
      </div>
    </Link>
  );
}

async function loadHome(
  id: string,
  signal: AbortSignal,
): Promise<HomeCard | null> {
  try {
    const response = await fetch(`/api/homes/${id}`, { signal });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}
