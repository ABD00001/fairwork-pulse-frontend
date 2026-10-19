
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Generate a static website for AWS Amplify Hosting
  output: "export",

  // Generate index.html inside each route directory
  trailingSlash: true,

  // Keep existing Tailwind CSS Turbopack configuration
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
