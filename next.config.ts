import type { NextConfig } from "next";
import { withDualmark } from "@dualmark/nextjs";
import { SITE_URL } from "./lib/dualmark";

/** Files in public/ that pages load. Their names stay the same across deploys. */
const CACHED_PUBLIC = [
  "/figures/:path*",
  "/repo-window/:path*",
  "/hero-sky.webp",
  "/hero-sky-portrait.webp",
  "/hero-clouds.webp",
  "/hero-clouds-portrait.webp",
  "/logo.svg",
  "/icon-192.png",
  "/icon-512.png",
];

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
  // Next serves public/ with max-age=0, so browsers ask again on every use. A day
  // fresh, then a week of using the old copy while the new one is fetched. Not in
  // dev, where an edited file has to show at once.
  async headers() {
    if (process.env.NODE_ENV !== "production") return [];
    const value = "public, max-age=86400, stale-while-revalidate=604800";
    return CACHED_PUBLIC.map((source) => ({ source, headers: [{ key: "Cache-Control", value }] }));
  },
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
