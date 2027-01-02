import type { LandlordReviewCard } from "@upatayo/api-client";
import { api } from "./api";
import { open } from "./open";

export const landlordKinds: Record<LandlordReviewCard["kind"], string> = {
  INDIVIDUAL: "Rents out their own homes",
  PROPERTY_MANAGER: "Manages homes for others",
};

export function openLandlordReviews(after?: string) {
  const address = after ? `/landlords?after=${after}` : "/landlords";
  return open(address, () => api().getLandlordReviews(after));
}

export function openLandlord(id: string) {
  return open(`/landlords/${id}`, () => api().getLandlordForAdmin(id));
}
