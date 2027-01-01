import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: { "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" } },
  },
  images: {
    remotePatterns: process.env.R2_PUBLIC_URL
      ? [new URL(`${process.env.R2_PUBLIC_URL.replace(/\/$/, "")}/**`)]
      : [],
    minimumCacheTTL: 2678400,
  },
  async redirects() {
    return [{ source: "/properties", destination: "/", permanent: true }];
  },
};

export default nextConfig;
