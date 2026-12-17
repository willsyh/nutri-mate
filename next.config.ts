import type { NextConfig } from "next";

/**
 * Built as plain static files (the `out` folder) so the whole app can run
 * inside the Android app without a server. Static export doesn't support
 * Cache Components, Partial Prefetching or the image optimizer yet.
 */
const nextConfig: NextConfig = {
  output: "export",
  reactCompiler: true,
  images: {
    unoptimized: true,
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
