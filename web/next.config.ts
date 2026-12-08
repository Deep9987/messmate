import type { NextConfig } from "next";

// In local development the Express API runs separately on port 4000.
// In production on Vercel, vercel.json routes /api/* to the backend service.
const devApi = process.env.API_PROXY_URL ?? (process.env.NODE_ENV === "development" ? "http://localhost:4000" : null);

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async rewrites() {
    return devApi ? [{ source: "/api/:path*", destination: `${devApi}/api/:path*` }] : [];
  },
};

export default nextConfig;
