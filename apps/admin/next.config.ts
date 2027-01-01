import type { NextConfig } from "next";

const config: NextConfig = {
  agentRules: false,
  cacheComponents: true,
  experimental: { agentUpgrade: false },
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"] } },
  },
  headers: async () => [
    {
      source: "/:path*",
      headers: [{ key: "X-Frame-Options", value: "DENY" }],
    },
  ],
};

export default config;
