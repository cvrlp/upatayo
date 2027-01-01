import { expect, test } from "vitest";
import { buildPlaces, type OfficialList, toMigration } from "./places.ts";

const at = { latitude: 10, longitude: 123 };

const list: OfficialList = {
  regions: [
    { psgc_code: "0700000000", name: "Region VII (Central Visayas)" },
    { psgc_code: "1100000000", name: "Region XI (Davao Region)" },
    { psgc_code: "1300000000", name: "National Capital Region (NCR)" },
    {
      psgc_code: "1900000000",
      name: "Bangsamoro Autonomous Region In Muslim Mindanao (BARMM)",
    },
  ].map((region) => ({ ...region, population: 9, coordinate: at })),
  provinces: [
    ["0702200000", "Cebu", "0700000000", "072200000"],
    ["0730699999", "City of Cebu (Independent City)", "0700000000", null],
    ["1102400000", "Davao del Sur", "1100000000", "112400000"],
    ["1300000000", "National Capital Region (NCR)", "1300000000", "130000000"],
    ["1999900000", "Special Geographic Area", "1900000000", null],
  ].map(([psgc_code, name, region_code, correspondence_code]) => ({
    psgc_code: psgc_code as string,
    name: name as string,
    region_code: region_code as string,
    correspondence_code,
    population: 5,
    coordinate: at,
  })),
  cities: [
    ["0702201000", "Mun", "Alcantara", "0702200000", "072201000"],
    ["0730600000", "City", "City of Cebu", "0730699999", "072217000"],
    ["1130700000", "City", "City of Davao", "1130799999", "112402000"],
    ["1380300000", "City", "City of Makati", "1300000000", "137602000"],
    ["1380600000", "City", "City of Manila", "1300000000", "133900000"],
    ["1380601000", "SubMun", "Tondo I/II", "1300000000", "133901000"],
    ["1999901000", "Mun", "Kapalawan", "1999900000", null],
  ].map(([psgc_code, geographic_level, name, province_code, old]) => ({
    psgc_code: psgc_code as string,
    geographic_level: geographic_level as "City" | "Mun" | "SubMun",
    name: name as string,
    province_code: province_code as string,
    region_code: `${psgc_code?.slice(0, 2)}00000000`,
    correspondence_code: old,
    population: 3,
    coordinate: at,
  })),
  barangays: [
    ["0730600041", "Lahug", "0730600000", "hdx_exact_2023"],
    ["1380300020", "Poblacion", "1380300000", "fallback_unverified"],
    ["1380601001", "Barangay 1", "1380601000", "hdx_exact_2023"],
    ["1999901001", "Kib-Ayao", "1999901000", "fallback_unverified"],
  ].map(([psgc_code, name, city_code, coordinate_source]) => ({
    psgc_code: psgc_code as string,
    name: name as string,
    city_code: city_code as string,
    coordinate_source: coordinate_source as string,
    population: 1,
    coordinate: { latitude: 11, longitude: 124 },
  })),
};

const places = new Map(buildPlaces(list).map((place) => [place.code, place]));

test("regions have short names", () => {
  expect(places.get("1300000000")?.label).toBe("Metro Manila");
  expect(places.get("0700000000")?.label).toBe("Central Visayas");
});

test("the official name is kept when ours is different", () => {
  expect(places.get("1380300000")?.officialName).toBe("City of Makati");
  expect(places.get("1300000000")?.officialName).toBe(
    "National Capital Region (NCR)",
  );
  expect(places.get("0702201000")?.officialName).toBeNull();
  expect(places.get("1380300020")?.officialName).toBeNull();
});

test("only real provinces are kept", () => {
  const provinces = [...places.values()].filter((p) => p.level === "PROVINCE");
  expect(provinces.map((p) => p.name)).toEqual(["Cebu", "Davao del Sur"]);
});

test("an independent city belongs to the province around it", () => {
  expect(places.get("0730600000")).toMatchObject({
    label: "Cebu City, Cebu",
    provinceCode: "0702200000",
  });
});

test("a city keeps City in its name when another place shares the name", () => {
  expect(places.get("1130700000")?.label).toBe("Davao City, Davao del Sur");
  expect(places.get("1380300000")?.label).toBe("Makati, Metro Manila");
});

test("a place without a province shows its region", () => {
  expect(places.get("1999901000")?.label).toBe("Kapalawan, Bangsamoro");
});

test("a Manila district belongs to Manila", () => {
  expect(places.get("1380601000")).toMatchObject({
    level: "DISTRICT",
    label: "Tondo, Manila",
    cityCode: "1380600000",
    districtCode: "1380601000",
  });
});

test("a barangay knows every place around it", () => {
  expect(places.get("1380601001")).toMatchObject({
    label: "Barangay 1, Tondo, Manila",
    regionCode: "1300000000",
    provinceCode: null,
    cityCode: "1380600000",
    districtCode: "1380601000",
  });
  expect(places.get("0730600041")?.label).toBe("Lahug, Cebu City");
});

test("a barangay without a trusted position uses its city's", () => {
  expect(places.get("1380300020")).toMatchObject(at);
});

test("towns that the list puts in the sea are moved", () => {
  const town = places.get("1999901000");
  expect(town?.latitude).toBeGreaterThan(7);
  expect(places.get("1999901001")?.latitude).toBe(town?.latitude);
});

test("an unknown parent stops the update", () => {
  const [barangay] = list.barangays;
  const broken = {
    ...list,
    barangays: [{ ...barangay, city_code: "0000000000" }],
  } as OfficialList;
  expect(() => buildPlaces(broken)).toThrow("0000000000");
});

test("a position outside the Philippines stops the update", () => {
  const [town, ...others] = list.cities;
  const broken = {
    ...list,
    cities: [
      { ...town, coordinate: { latitude: 35, longitude: 139 } },
      ...others,
    ],
  } as OfficialList;
  expect(() => buildPlaces(broken)).toThrow("Alcantara");
});

test("the migration holds one line for each place", () => {
  const lines = toMigration([...places.values()]).split("\n");
  expect(lines).toContain(
    "0730600041\tBARANGAY\tLahug\tLahug, Cebu City\t\\N\t0700000000\t0702200000\t0730600000\t\\N\t1\t11\t124",
  );
});
