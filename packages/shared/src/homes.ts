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
