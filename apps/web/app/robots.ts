import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { setting } from "@/lib/settings";

export default async function robots(): Promise<MetadataRoute.Robots> {
  await connection();

  return {
    rules: {
      userAgent: "*",
      disallow: ["/account", "/saved", "/landlord", "/auth", "/api"],
    },
    sitemap: new URL("/sitemap.xml", setting("APP_URL")).href,
  };
}
