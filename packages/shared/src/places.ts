export interface PlaceChoice {
  code: string | null;
  label: string;
  hint: string;
}

export const everywhere: PlaceChoice = {
  code: null,
  label: "All of the Philippines",
  hint: "Every home we have",
};

export const popularPlaces: PlaceChoice[] = [
  everywhere,
  {
    code: "1300000000",
    label: "Metro Manila",
    hint: "Makati, Quezon City, Taguig and more",
  },
  { code: "0730600000", label: "Cebu City", hint: "Lahug, IT Park, Mabolo" },
  { code: "1130700000", label: "Davao City", hint: "Matina, Lanang, Buhangin" },
  { code: "0631000000", label: "Iloilo City", hint: "Mandurriao, Jaro, Molo" },
  { code: "1430300000", label: "Baguio", hint: "Session Road, Camp 7" },
];

const levelLabels = {
  REGION: "Region",
  PROVINCE: "Province",
  CITY: "City or town",
  DISTRICT: "District",
  BARANGAY: "Barangay",
};

export function toPlaceChoice(place: {
  code: string;
  label: string;
  level: keyof typeof levelLabels;
}): PlaceChoice {
  return {
    code: place.code,
    label: place.label,
    hint: levelLabels[place.level],
  };
}
