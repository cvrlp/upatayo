import type { HomeDetails, LandlordHomeResponse } from "@upatayo/api-client";

export function needsNewApproval(
  home: Pick<LandlordHomeResponse, "status" | "details">,
  details: HomeDetails,
) {
  return (
    wasApproved(home.status) && contentOf(details) !== contentOf(home.details)
  );
}

export function wasApproved(status: LandlordHomeResponse["status"]) {
  return status === "PUBLISHED" || status === "PAUSED" || status === "RENTED";
}

function contentOf({ position, ...details }: HomeDetails) {
  return JSON.stringify([
    position?.latitude,
    position?.longitude,
    ...Object.entries(details)
      .map(([name, value]) => [
        name,
        typeof value === "string" ? value.trim() || null : (value ?? null),
      ])
      .sort(),
  ]);
}
