import type { NextConfig } from "next";
import { withDualmark } from "@dualmark/nextjs";
import { SITE_URL } from "./lib/dualmark";

const nextConfig: NextConfig = {
  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        // CSS modules (Arc's components, the dashboard) don't use Tailwind, and
        // `as: "*.css"` would turn them into global CSS and drop their styles.
        condition: { not: { path: /\.module\.css$/ } },
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

// Adds the Dualmark packages to transpilePackages and checks the config at boot.
export default withDualmark(nextConfig, { siteUrl: SITE_URL });
