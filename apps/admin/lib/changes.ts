import type {
  ApprovedVersion,
  HomeDetails,
  PlaceResponse,
} from "@upatayo/api-client";
import { furnishingLabels } from "@upatayo/shared";

export interface Fact {
  label: string;
  value: string | null;
  before?: string | null;
}

export type DetailChanges = ReturnType<typeof compareDetails>;
export type PhotoChanges = ReturnType<typeof comparePhotos>;

type Values = Record<string, string | number | null | undefined>;
type Approved = ApprovedVersion | null | undefined;
type Position = NonNullable<HomeDetails["position"]>;

const METERS_PER_DEGREE = 111_320;

export function compareDetails(
  details: HomeDetails,
  barangay: PlaceResponse | null | undefined,
  approved: Approved,
) {
  const before = approved?.details;
  return {
    facts: compare(factsOf(details), before && factsOf(before)),
    address: compare(
      addressOf(details, barangay),
      before && addressOf(before, approved.barangay),
    ),
    pinMoved: metersBetween(before?.position, details.position),
  };
}

export function comparePhotos(photos: { id: string }[], approved: Approved) {
  const now = photos.map(({ id }) => id);
  const before = approved?.photoIds ?? now;
  const kept = now.filter((id) => before.includes(id));
  const keptBefore = before.filter((id) => now.includes(id));
  return {
    added: new Set(now.filter((id) => !before.includes(id))),
    removed: before.length - keptBefore.length,
    reordered: kept.some((id, index) => id !== keptBefore[index]),
  };
}

export function changedNames(
  { facts, address, pinMoved }: DetailChanges,
  { added, removed, reordered }: PhotoChanges,
) {
  const names = [...facts, ...address]
    .filter(({ before }) => before !== undefined)
    .map(({ label }) => label.toLowerCase());
  if (pinMoved > 0) names.push("pin");
  if (added.size > 0 || removed > 0 || reordered) names.push("photos");
  return names;
}

function factsOf(details: HomeDetails): Values {
  const { floorAreaSqm, furnishing } = details;
  return {
    Title: details.title,
    Description: details.description,
    "House rules": details.houseRules,
    Bedrooms: details.bedrooms,
    Bathrooms: details.bathrooms,
    "Floor area": floorAreaSqm && `${floorAreaSqm} square meters`,
    Furniture: furnishing && furnishingLabels[furnishing],
  };
}

function addressOf(
  { streetAddress }: HomeDetails,
  barangay: PlaceResponse | null | undefined,
): Values {
  return { "Street address": streetAddress, Barangay: barangay?.label };
}

function compare(now: Values, before: Values | null | undefined): Fact[] {
  return Object.keys(now).map((label) => {
    const fact = { label, value: textOf(now[label]) };
    if (!before || textOf(before[label]) === fact.value) return fact;
    return { ...fact, before: textOf(before[label]) };
  });
}

function textOf(value: Values[string]) {
  return value?.toString() ?? null;
}

function metersBetween(
  one: Position | null | undefined,
  other: Position | null | undefined,
) {
  if (!one || !other) return 0;
  const up = one.latitude - other.latitude;
  const across =
    (one.longitude - other.longitude) *
    Math.cos((one.latitude * Math.PI) / 180);
  return Math.round(Math.hypot(up, across) * METERS_PER_DEGREE);
}
