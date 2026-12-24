import path from "node:path";
import type { NextConfig } from "next";

const projectRoot = path.resolve(
  typeof __dirname === "string" ? __dirname : process.cwd()
);

const nextConfig: NextConfig = {
  turbopack: {
    root: projectRoot,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
