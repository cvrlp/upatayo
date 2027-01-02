import type { MetadataRoute } from "next";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { api } from "@/lib/api";
import { placeAddress } from "@/lib/search";
import { setting } from "@/lib/settings";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const { homes, cities } = await homeDirectory();

  return [
    "/",
    ...cities.map(placeAddress),
    ...homes.map((id) => `/homes/${id}`),
  ].map((address) => ({
    url: new URL(address, setting("APP_URL")).href.replaceAll("&", "&amp;"),
  }));
}

async function homeDirectory() {
  "use cache";
  cacheLife("hours");

  return api().getHomeDirectory();
}
