"use client";

import type { PhotoResponse } from "@upatayo/api-client";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { photoFrame } from "./shapes";

interface PhotoPagerProps {
  address: string;
  title: string;
  photos: PhotoResponse[];
  loadAtOnce: boolean;
}

const place = "w-full flex-none snap-center snap-always";

export function PhotoPager({
  address,
  title,
  photos,
  loadAtOnce,
}: PhotoPagerProps) {
  const row = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);
  const [furthest, setFurthest] = useState(0);

  function see(row: HTMLDivElement) {
    const pageIsHidden = row.clientWidth === 0;
    if (pageIsHidden) return;
    const index = Math.round(row.scrollLeft / row.clientWidth);
    setShown(index);
    setFurthest((before) => Math.max(before, index));
  }

  function turn(by: number) {
    row.current?.scrollBy({ left: by * row.current.clientWidth });
  }

  return (
    <div className={`group relative isolate ${photoFrame}`}>
      <div
        ref={row}
        className="flex h-full snap-x snap-mandatory scrollbar-none overflow-x-auto overscroll-x-contain scroll-smooth motion-reduce:scroll-auto"
        tabIndex={-1}
        onScroll={(event) => see(event.currentTarget)}
      >
        {photos.map((photo, index) =>
          index <= furthest + 1 ? (
            <Link
              key={photo.id}
              className={place}
              href={address}
              tabIndex={-1}
              draggable={false}
            >
              <Image
                src={photo.large}
                width={photo.width}
                height={photo.height}
                alt={`${title}, ${index + 1} of ${photos.length}`}
                className="size-full object-cover"
                loading={loadAtOnce && index === 0 ? "eager" : "lazy"}
                sizes="(max-width: 620px) calc(100vw - 2.5rem), 25rem"
                draggable={false}
              />
            </Link>
          ) : (
            <div key={photo.id} className={place} />
          ),
        )}
      </div>
      <TurnButton
        label={`Previous photo of ${title}`}
        side="left-3"
        arrow="M9 2 4 7l5 5"
        disabled={shown === 0}
        onClick={() => turn(-1)}
      />
      <TurnButton
        label={`Next photo of ${title}`}
        side="right-3"
        arrow="m5 2 5 5-5 5"
        disabled={shown >= photos.length - 1}
        onClick={() => turn(1)}
      />
      <div
        className="pointer-events-none absolute inset-x-0 bottom-3.5 flex justify-center gap-1.5"
        aria-hidden
      >
        {photos.map((photo, index) => (
          <i
            key={photo.id}
            className={`h-1.75 rounded-sm transition-[width] duration-250 motion-reduce:transition-none ${index === shown ? "w-4.5 bg-white" : "w-1.75 bg-white/65"}`}
          />
        ))}
      </div>
    </div>
  );
}

interface TurnButtonProps {
  label: string;
  side: string;
  arrow: string;
  disabled: boolean;
  onClick: () => void;
}

function TurnButton({ label, side, arrow, ...button }: TurnButtonProps) {
  return (
    <button
      type="button"
      className={`absolute top-1/2 grid size-9.5 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white opacity-0 shadow-[0_2px_8px_rgb(0_0_0/0.2)] transition-opacity focus-visible:opacity-100 group-hover:enabled:opacity-100 ${side}`}
      aria-label={label}
      {...button}
    >
      <svg
        aria-hidden="true"
        className="w-3.5 fill-none stroke-black stroke-[2.2]"
        strokeLinecap="round"
        strokeLinejoin="round"
        viewBox="0 0 14 14"
      >
        <path d={arrow} />
      </svg>
    </button>
  );
}
