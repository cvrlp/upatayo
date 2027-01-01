interface Position {
  latitude: number;
  longitude: number;
}

interface OfficialPlace {
  psgc_code: string;
  name: string;
  population?: number | null;
  coordinate: Position;
  correspondence_code?: string | null;
}

interface OfficialProvince extends OfficialPlace {
  region_code: string;
}

interface OfficialCity extends OfficialProvince {
  geographic_level: "City" | "Mun" | "SubMun";
  province_code: string;
}

interface OfficialBarangay extends OfficialPlace {
  city_code: string;
  coordinate_source: string;
}

export interface OfficialList {
  regions: OfficialPlace[];
  provinces: OfficialProvince[];
  cities: OfficialCity[];
  barangays: OfficialBarangay[];
}

export interface Place extends Position {
  code: string;
  level: "REGION" | "PROVINCE" | "CITY" | "DISTRICT" | "BARANGAY";
  name: string;
  label: string;
  officialName: string | null;
  regionCode: string;
  provinceCode: string | null;
  cityCode: string | null;
  districtCode: string | null;
  population: number;
}

const METRO_MANILA = "1300000000";
const MANILA = "1380600000";
const SPECIAL_AREA = "1999900000";

const REGION_NAMES: Record<string, string> = {
  "0100000000": "Ilocos Region",
  "0200000000": "Cagayan Valley",
  "0300000000": "Central Luzon",
  "0400000000": "CALABARZON",
  "0500000000": "Bicol Region",
  "0600000000": "Western Visayas",
  "0700000000": "Central Visayas",
  "0800000000": "Eastern Visayas",
  "0900000000": "Zamboanga Peninsula",
  "1000000000": "Northern Mindanao",
  "1100000000": "Davao Region",
  "1200000000": "SOCCSKSARGEN",
  "1300000000": "Metro Manila",
  "1400000000": "Cordillera",
  "1600000000": "Caraga",
  "1700000000": "MIMAROPA",
  "1800000000": "Negros Island Region",
  "1900000000": "Bangsamoro",
};

const CORRECTED_TOWNS: Record<string, Position> = {
  "1999901000": { latitude: 7.241667, longitude: 124.791667 },
  "1999902000": { latitude: 7.232888, longitude: 124.844711 },
  "1999903000": { latitude: 7.125, longitude: 124.475 },
  "1999904000": { latitude: 7.105556, longitude: 124.494444 },
  "1999905000": { latitude: 7.205556, longitude: 124.375 },
  "1999906000": { latitude: 7.061, longitude: 124.678 },
  "1999907000": { latitude: 6.975, longitude: 124.683333 },
  "1999908000": { latitude: 7.047222, longitude: 124.613889 },
};

export function buildPlaces(list: OfficialList): Place[] {
  const regions = list.regions.map(toRegion);
  const provinces = list.provinces.filter(isRealProvince).map(toProvince);
  const cityName = cityNames(list);
  const byCode = index([...regions, ...provinces]);
  const provinceByOldCode = new Map(
    list.provinces
      .filter(isRealProvince)
      .flatMap(({ correspondence_code, psgc_code }) =>
        correspondence_code
          ? [[correspondence_code.slice(0, 4), psgc_code] as const]
          : [],
      ),
  );

  const cities = list.cities
    .filter((city) => city.geographic_level !== "SubMun")
    .map((city): Place => {
      const region = find(byCode, city.region_code);
      const provinceCode =
        byCode.get(city.province_code)?.level === "PROVINCE"
          ? city.province_code
          : (provinceByOldCode.get(
              city.correspondence_code?.slice(0, 4) ?? "",
            ) ?? null);
      const around = provinceCode ? find(byCode, provinceCode) : region;
      const name = cityName(city);
      return {
        ...basics(city, name),
        ...(CORRECTED_TOWNS[city.psgc_code] ?? city.coordinate),
        level: "CITY",
        label: `${name}, ${around.name}`,
        regionCode: region.code,
        provinceCode,
        cityCode: city.psgc_code,
        districtCode: null,
      };
    });
  for (const city of cities) byCode.set(city.code, city);

  const districts = list.cities
    .filter((city) => city.geographic_level === "SubMun")
    .map((district): Place => {
      const manila = find(byCode, MANILA);
      const name = district.name.replace(" I/II", "");
      return {
        ...manila,
        ...basics(district, name),
        ...district.coordinate,
        level: "DISTRICT",
        label: `${name}, ${manila.name}`,
        districtCode: district.psgc_code,
      };
    });
  for (const district of districts) byCode.set(district.code, district);

  const barangays = list.barangays.map((barangay): Place => {
    const parent = find(byCode, barangay.city_code);
    const name = lowerSmallWords(barangay.name);
    const trusted = barangay.coordinate_source !== "fallback_unverified";
    return {
      ...parent,
      ...basics(barangay, name),
      ...(trusted ? barangay.coordinate : {}),
      level: "BARANGAY",
      label: `${name}, ${parent.level === "DISTRICT" ? parent.label : parent.name}`,
    };
  });

  const places = [
    ...regions,
    ...provinces,
    ...cities,
    ...districts,
    ...barangays,
  ];
  places.forEach(refuseWrongPosition);
  return places;
}

export function toMigration(places: Place[]): string {
  const columns =
    "code, level, name, label, official_name, region_code, province_code, city_code, district_code, population, latitude, longitude";
  const rows = places.map((place) =>
    [
      place.code,
      place.level,
      place.name,
      place.label,
      place.officialName,
      place.regionCode,
      place.provinceCode,
      place.cityCode,
      place.districtCode,
      place.population,
      place.latitude,
      place.longitude,
    ]
      .map((value) => value ?? "\\N")
      .join("\t"),
  );
  const updates = columns
    .split(", ")
    .slice(1)
    .map((column) => `    ${column} = excluded.${column}`)
    .join(",\n");

  return `create temporary table incoming_place on commit drop as
select ${columns}
from listings.place
with no data;

copy incoming_place (${columns}) from stdin;
${rows.join("\n")}
\\.

insert into listings.place (${columns})
select ${columns}
from incoming_place
on conflict (code) do update set
${updates};
`;
}

function toRegion(region: OfficialPlace): Place {
  const name = REGION_NAMES[region.psgc_code];
  if (!name) throw new Error(`Add a short name for ${region.name}.`);
  return {
    ...basics(region, name),
    ...region.coordinate,
    level: "REGION",
    label: name,
    regionCode: region.psgc_code,
    provinceCode: null,
    cityCode: null,
    districtCode: null,
  };
}

function toProvince(province: OfficialProvince): Place {
  const name = lowerSmallWords(province.name);
  return {
    ...basics(province, name),
    ...province.coordinate,
    level: "PROVINCE",
    label: name,
    regionCode: province.region_code,
    provinceCode: province.psgc_code,
    cityCode: null,
    districtCode: null,
  };
}

function isRealProvince({ psgc_code, name }: OfficialPlace): boolean {
  return (
    psgc_code.endsWith("00000") &&
    psgc_code !== METRO_MANILA &&
    psgc_code !== SPECIAL_AREA &&
    !name.includes("(Not a Province)")
  );
}

function cityNames(list: OfficialList): (city: OfficialCity) => string {
  const provinces = list.provinces.filter(isRealProvince).map((p) => p.name);
  const towns = new Map<string, number>();
  for (const city of list.cities) {
    if (city.geographic_level === "SubMun") continue;
    const name = withoutCity(city.name);
    towns.set(name, (towns.get(name) ?? 0) + 1);
  }

  return (city) => {
    const name = withoutCity(city.name);
    const shared =
      (towns.get(name) ?? 0) > 1 ||
      provinces.some((p) => `${p} `.startsWith(`${name} `));
    const officialSuffix = city.name.endsWith(" City");
    const isCity = city.geographic_level === "City";
    return lowerSmallWords(
      isCity && (shared || officialSuffix) ? `${name} City` : name,
    );
  };
}

function withoutCity(name: string): string {
  return name
    .replace(/^(?:Science |Island Garden )?City of /, "")
    .replace(/ City$/, "");
}

function lowerSmallWords(name: string): string {
  return name.replace(/(?<= )(?:De|Del|Dela|Sa|Ng|Of|And)(?= )/g, (word) =>
    word.toLowerCase(),
  );
}

function basics(place: OfficialPlace, name: string) {
  return {
    code: place.psgc_code,
    name,
    officialName: place.name === name ? null : place.name,
    population: place.population ?? 0,
  };
}

function index(places: Place[]): Map<string, Place> {
  return new Map(places.map((place) => [place.code, place]));
}

function find(places: Map<string, Place>, code: string): Place {
  const place = places.get(code);
  if (!place) throw new Error(`The list has no place with the code ${code}.`);
  return place;
}

function refuseWrongPosition({ label, latitude, longitude }: Place) {
  const inside =
    latitude > 4 && latitude < 21.5 && longitude > 114 && longitude < 127;
  if (!inside) throw new Error(`${label} is not in the Philippines.`);
}
