import type { NextConfig } from "next";
import { resolve } from "node:path";

// A static export: the same build is hosted on the web and packaged by Capacitor.
const config: NextConfig = {
  output: "export",
  trailingSlash: true,
  images: { unoptimized: true },
  transpilePackages: ["@zilla/game-core"],
  turbopack: { root: resolve(__dirname, "../..") },
};
export default config;
