import type { NextConfig } from "next";

// Served by GitHub Pages at https://nurullahmencik.github.io/kariyer-asistani/
const basePath = "/kariyer-asistani";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  reactStrictMode: true,
  poweredByHeader: false,
  // Do not write an AGENTS.md into the repository on `next dev`.
  agentRules: false,
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath,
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
