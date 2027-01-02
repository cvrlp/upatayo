import { securityHeaders } from "@upatayo/web-security";
import type { NextConfig } from "next";

const photosUrl = process.env.PHOTOS_URL;

const config: NextConfig = {
  agentRules: false,
  cacheComponents: true,
  experimental: { agentUpgrade: false },
  headers: async () => [{ source: "/:path*", headers: securityHeaders }],
  images: {
    remotePatterns: photosUrl ? [new URL(`${photosUrl}/**`)] : [],
    dangerouslyAllowLocalIP: photosUrl?.startsWith("http://"),
    maximumRedirects: 0,
    formats: ["image/avif", "image/webp"],
    imageSizes: [384],
    deviceSizes: [640, 828, 1080, 1920],
  },
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } },
  },
};

export default config;
