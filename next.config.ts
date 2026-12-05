import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // cacheComponents: true,  // disabled: incompatible with dynamic auth routes
  // partialPrefetching: true,  // requires cacheComponents
  experimental: {
    // Cache segmen halaman di client agar navigasi ulang terasa instan
    staleTimes: { dynamic: 15, static: 180 },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
