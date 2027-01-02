import { moveInLabel } from "./moving";

export interface HomeFacts {
  bedrooms: number;
  floorAreaSqm: number;
  furnishing: "UNFURNISHED" | "SEMI_FURNISHED" | "FURNISHED";
}

const furnishingWords = {
  UNFURNISHED: null,
  SEMI_FURNISHED: "semi-furnished",
  FURNISHED: "furnished",
};

const counts = new Intl.NumberFormat("en-PH");

export function homesLabel(homes: number): string {
  return homes === 1 ? "1 home" : `${counts.format(homes)} homes`;
}

export function bedroomsLabel(bedrooms: number): string {
  if (bedrooms === 0) return "Studio";
  return bedrooms === 1 ? "1 bedroom" : `${bedrooms} bedrooms`;
}

export function homeSummary(home: HomeFacts): string {
  const facts = [
    bedroomsLabel(home.bedrooms),
    `${home.floorAreaSqm} sqm`,
    furnishingWords[home.furnishing],
  ];
  return facts.filter((fact) => fact !== null).join(", ");
}

export const furnishingLabels = {
  UNFURNISHED: "Not furnished",
  SEMI_FURNISHED: "Partly furnished",
  FURNISHED: "Furnished",
};

export function factsOf(
  home: HomeFacts & {
    bathrooms: number;
    petsAllowed: boolean;
    availableFrom: string;
  },
  now: Date,
) {
  const { bathrooms } = home;
  return [
    { icon: "bed", text: bedroomsLabel(home.bedrooms) },
    {
      icon: "bath",
      text: bathrooms === 1 ? "1 bathroom" : `${bathrooms} bathrooms`,
    },
    { icon: "size", text: `${home.floorAreaSqm} square meters` },
    { icon: "sofa", text: furnishingLabels[home.furnishing] },
    { icon: "paw", text: home.petsAllowed ? "Pets allowed" : "No pets" },
    { icon: "calendar", text: moveInLabel(home.availableFrom, now) },
  ] as const;
}
