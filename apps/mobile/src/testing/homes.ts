import type { HomeCard, HomeResponse } from "@upatayo/api-client";

export const studio: HomeCard = {
  id: "home-102",
  spot: "Poblacion, Makati",
  title: "Bright white studio",
  bedrooms: 0,
  floorAreaSqm: 30,
  furnishing: "FURNISHED",
  petsAllowed: false,
  monthlyTotalCentavos: 1_857_600,
  photos: [photo("studio-1"), photo("studio-2")],
};

export const flat: HomeCard = {
  ...studio,
  id: "home-111",
  spot: "Camp 7, Baguio",
  title: "Flat with glass walls",
  bedrooms: 2,
  monthlyTotalCentavos: 2_373_600,
  photos: [photo("flat-1")],
};

export const studioDetails: HomeResponse = {
  ...studio,
  bathrooms: 1,
  rentCentavos: 1_800_000,
  serviceFeeCentavos: 57_600,
  depositMonths: 2,
  advanceMonths: 1,
  availableFrom: "2026-12-01",
  description: "A quiet studio near the river.",
  houseRules: "No smoking.",
  landlordName: "Sample Landlord",
  approximateLatitude: 14.56,
  approximateLongitude: 121.03,
};

function photo(id: string) {
  const address = (width: number) => `http://photos.test/${id}/${width}.jpg`;
  return {
    id,
    width: 1920,
    height: 1280,
    small: address(480),
    medium: address(960),
    large: address(1920),
  };
}
