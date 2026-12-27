import path from "node:path";
import type { NextConfig } from "next";

// The checkout package and the SDK are read from this repository's own folders.
const root = path.join(__dirname, "../..");

const config: NextConfig = {
  output: "standalone",
  outputFileTracingRoot: root,
  turbopack: { root },
  // Types are checked by `npm run typecheck`, which `npm run build` runs first.
  typescript: { ignoreBuildErrors: true },
  experimental: { inlineCss: true },
  images: { loader: "custom", loaderFile: "./lib/image-loader.ts" },
};

export default config;
