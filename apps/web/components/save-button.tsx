"use client";

import { HeartIcon } from "./icons";
import { changeSaved, useSaved } from "./saved-store";

interface SaveHeartProps {
  id: string;
  title: string;
  wasSaved: boolean;
}

export function SaveHeart({ id, title, wasSaved }: SaveHeartProps) {
  const saved = useSaved(id, wasSaved);

  return (
    <button
      type="button"
      className="group/heart absolute top-1.5 right-1.5 grid size-12 cursor-pointer place-items-center rounded-full"
      aria-label={`Save ${title}`}
      aria-pressed={saved}
      onClick={() => changeSaved(id, !saved)}
    >
      <HeartIcon
        className={`w-7 stroke-white stroke-2 transition group-hover/heart:scale-110 group-active/heart:scale-90 motion-reduce:transition-none ${saved ? "fill-accent" : "fill-black/45"}`}
      />
    </button>
  );
}

export function SaveButton({ id }: { id: string }) {
  const saved = useSaved(id);

  return (
    <button
      type="button"
      className="absolute z-10 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full font-semibold max-md:top-3.5 max-md:right-[calc(1rem-var(--spacing-edge))] max-md:size-11.5 max-md:justify-center max-md:bg-white max-md:shadow-[0_2px_8px_rgb(0_0_0/0.18)] md:-top-14.5 md:-right-3.5 md:px-3.5 md:hover:bg-soft"
      onClick={() => changeSaved(id, !saved)}
    >
      <HeartIcon
        className={`w-5.5 stroke-2 ${saved ? "fill-accent stroke-accent" : "fill-none stroke-black"}`}
      />
      <span className="max-md:sr-only">{saved ? "Saved" : "Save"}</span>
    </button>
  );
}
