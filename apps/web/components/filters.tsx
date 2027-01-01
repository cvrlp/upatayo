"use client";

import { Popover } from "@base-ui/react/popover";
import { bedroomsLabel } from "@upatayo/shared";
import { mainButton, quietButton } from "@upatayo/web-ui";
import { type FormEvent, useState } from "react";
import { field, panel } from "./panel";
import { useSearch } from "./search-provider";

const sizes = [
  { label: "Any size", bedrooms: null },
  { label: bedroomsLabel(0), bedrooms: 0 },
  { label: bedroomsLabel(1), bedrooms: 1 },
  { label: "2 or more", bedrooms: 2 },
];

const chip =
  "h-11.5 flex-none cursor-pointer rounded-full px-5 font-semibold transition-colors";
const chipOn = `${chip} bg-accent text-white`;
const chipOff = `${chip} bg-soft hover:bg-soft-dark`;

export function Filters() {
  const { search, change } = useSearch();
  const { pets, furnished } = search;

  return (
    <section
      className="-mx-edge flex scrollbar-none gap-2.5 overflow-x-auto px-edge pt-5.5 pb-6.5"
      aria-label="Filters"
    >
      {sizes.map(({ label, bedrooms }) => (
        <Chip
          key={label}
          label={label}
          on={search.bedrooms === bedrooms}
          onClick={() => change({ bedrooms })}
        />
      ))}
      <hr className="mx-1 my-2.5 h-6.5 w-px flex-none border-0 bg-line" />
      <Chip
        label="Pets allowed"
        on={pets}
        onClick={() => change({ pets: !pets })}
      />
      <Chip
        label="Furnished"
        on={furnished}
        onClick={() => change({ furnished: !furnished })}
      />
      <MoreFilters />
    </section>
  );
}

interface ChipProps {
  label: string;
  on: boolean;
  onClick: () => void;
}

function Chip({ label, on, onClick }: ChipProps) {
  return (
    <button
      type="button"
      className={on ? chipOn : chipOff}
      aria-pressed={on}
      onClick={onClick}
    >
      {label}
    </button>
  );
}

function MoreFilters() {
  const { search, change } = useSearch();
  const [open, setOpen] = useState(false);
  const { minFloorArea, availableBy } = search;

  function show(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    apply(
      Number(form.get("size")) || null,
      form.get("moveIn")?.toString() || null,
    );
  }

  function apply(minFloorArea: number | null, availableBy: string | null) {
    setOpen(false);
    change({ minFloorArea, availableBy });
  }

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger
        className={minFloorArea || availableBy ? chipOn : chipOff}
      >
        More filters
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner
          className="z-20"
          sideOffset={12}
          collisionPadding={16}
        >
          <Popover.Popup className={panel} aria-label="More filters">
            <form className="grid gap-5 p-3" onSubmit={show}>
              <label className="grid gap-1.75 font-semibold">
                Move in by
                <input
                  type="date"
                  name="moveIn"
                  className={field}
                  defaultValue={availableBy ?? ""}
                />
              </label>
              <label className="grid gap-1.75 font-semibold">
                Smallest size in square meters
                <input
                  type="number"
                  name="size"
                  min={1}
                  max={9999}
                  className={field}
                  defaultValue={minFloorArea ?? ""}
                />
              </label>
              <div className="flex justify-between">
                <button
                  type="button"
                  className={quietButton}
                  onClick={() => apply(null, null)}
                >
                  Clear
                </button>
                <button type="submit" className={mainButton}>
                  Show homes
                </button>
              </div>
            </form>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
