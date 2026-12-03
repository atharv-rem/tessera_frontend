import type { NextConfig } from "next";
import { withDualmark } from "@dualmark/nextjs";
import { SITE_URL } from "./lib/dualmark";

const nextConfig: NextConfig = {
  // Memoizes components and hooks at build time, so client components (the
  // sortable tables, filters, charts) skip re-renders whose inputs didn't change.
  reactCompiler: true,
  experimental: {
    agentFeedback: true,
    // The native Rust React Compiler: no Babel pass, so builds stay fast.
    turbopackRustReactCompiler: true,
    staleTimes: {
      // Every dashboard page is static and only changes on a new deploy, so the
      // router can reuse a visited or prefetched page for 30 minutes (default 5).
      static: 1800,
    },
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    // Pins the project root: a package-lock.json in a parent folder otherwise
    // makes Turbopack warn on every build.
    root: __dirname,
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
