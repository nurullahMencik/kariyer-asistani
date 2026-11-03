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
    // ONNX Runtime's "bundle" build inlines its WebAssembly loader and makes the bundler emit a
    // second 26 MB copy of the .wasm file. The plain build loads both files from
    // public/ort/ (see scripts/copy-ort.mjs and src/lib/engine/embedder.ts) instead.
    resolveAlias: {
      "onnxruntime-web/webgpu": "./node_modules/onnxruntime-web/dist/ort.webgpu.min.mjs",
    },
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
