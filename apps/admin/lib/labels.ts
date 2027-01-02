import type { PhotoChanges } from "./changes";

const inManila = { dateStyle: "long", timeZone: "Asia/Manila" } as const;
const day = new Intl.DateTimeFormat("en-PH", inManila);
const time = new Intl.DateTimeFormat("en-PH", {
  ...inManila,
  timeStyle: "short",
});
const counts = new Intl.NumberFormat("en-PH");
const meters = distanceIn("meter");
const kilometers = distanceIn("kilometer");

export const dayLabel = (moment: string) => day.format(new Date(moment));
export const timeLabel = (moment: string) => time.format(new Date(moment));

export function distanceLabel(distance: number) {
  return distance < 1_000
    ? meters.format(distance)
    : kilometers.format(distance / 1_000);
}

export function waitingLabel(count: number, what: "home" | "landlord") {
  if (count === 1) return `1 ${what} is waiting`;
  return `${count === 0 ? "No" : counts.format(count)} ${what}s are waiting`;
}

export function photosLabel({ added, removed, reordered }: PhotoChanges) {
  return [
    added.size === 1 && "1 photo is new.",
    added.size > 1 && `${added.size} photos are new.`,
    removed === 1 && "1 was removed.",
    removed > 1 && `${removed} were removed.`,
    reordered && "The order changed.",
  ]
    .filter(Boolean)
    .join(" ");
}

function distanceIn(unit: "meter" | "kilometer") {
  return new Intl.NumberFormat("en-PH", {
    style: "unit",
    unit,
    unitDisplay: "long",
    maximumFractionDigits: 1,
  });
}
