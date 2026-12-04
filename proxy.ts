import { createDualmarkMiddleware } from "@dualmark/nextjs";
import { SITE_URL } from "@/lib/dualmark";

/**
 * Dualmark: `/x.md` and AI agents asking for `/x` get the markdown twin
 * (app/md/[...path]/route.ts); browsers get HTML plus a
 * `Link: </x.md>; rel="alternate"; type="text/markdown"` header.
 */
export default createDualmarkMiddleware({ siteUrl: SITE_URL });

export const config = {
  matcher: [
    {
      // Skips Next internals, the twin route itself, files in public/ (images,
      // task package zips), llms.txt, the run report (.json, .pdf) and the link preview image,
      // none of which has a markdown twin. figures/ holds the headline drawings' pages and scripts.
      source: "/((?!_next/|favicon.ico|md/|figures/|opengraph-image|twitter-image|.*\\.(?:svg|webp|png|jpe?g|gif|ico|txt|xml|json|pdf|webmanifest|zip)$).*)",
      // Prefetches, RSC payloads and Server Actions (Accept: text/x-component)
      // are not page loads; Dualmark would answer the last two with 406.
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "rsc" },
        { type: "header", key: "next-action" },
      ],
    },
  ],
};
