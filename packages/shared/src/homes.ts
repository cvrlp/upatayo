export interface HomeFacts {
  bedrooms: number;
  floorAreaSqm: number;
  furnishing: "UNFURNISHED" | "SEMI_FURNISHED" | "FURNISHED";
}

const furnishingLabels = {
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
    furnishingLabels[home.furnishing],
  ];
  return facts.filter((fact) => fact !== null).join(", ");
}
