import { fileURLToPath } from "node:url";
import path from "node:path";
import type { NextConfig } from "next";

const androidWebDir = path.dirname(fileURLToPath(import.meta.url));
const workspaceRoot = path.resolve(androidWebDir, "..");
const proxyUrl = new URL(
  process.env.ANDROID_PROXY_BASE_URL ?? "https://seelivetv.vercel.app"
);

if (proxyUrl.protocol !== "https:") {
  throw new Error("ANDROID_PROXY_BASE_URL must use HTTPS.");
}

const nextConfig: NextConfig = {
  output: "export",
  images: {
    unoptimized: true,
  },
  env: {
    NEXT_PUBLIC_PROXY_BASE_URL: proxyUrl.origin,
  },
  turbopack: {
    root: workspaceRoot,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
