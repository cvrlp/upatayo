import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildPlaces, toMigration } from "./places.ts";

const folder = process.argv[2];
if (!folder) {
  throw new Error("Add the folder that holds regions.json and the others.");
}

const read = (name: string) =>
  JSON.parse(readFileSync(join(folder, `${name}.json`), "utf8"));

const places = buildPlaces({
  regions: read("regions"),
  provinces: read("provinces"),
  cities: read("cities"),
  barangays: read("barangays"),
});

writeFileSync(
  new URL(
    "../../../backend/src/main/resources/db/migration/R__listings_places.sql",
    import.meta.url,
  ),
  toMigration(places),
);

console.log(`Wrote ${places.length} places.`);
