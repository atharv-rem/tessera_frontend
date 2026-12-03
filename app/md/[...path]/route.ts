/**
 * Markdown twins. proxy.ts rewrites `/x.md`, and requests from AI agents for
 * `/x`, to `/md/x`; this handler renders them. Prerendered at build time.
 *
 * No `export const dynamic`: it is removed under cacheComponents, and
 * generateStaticParams is enough to prerender every twin.
 */
import { createDualmarkRouteHandler } from "@dualmark/nextjs";
import { SITE_URL } from "@/lib/dualmark";
import { parameterizedRoutes, staticPages } from "@/lib/markdown-twins";

const handler = createDualmarkRouteHandler({
  siteUrl: SITE_URL,
  staticPages,
  parameterizedRoutes,
});

export const GET = handler.GET;
export const generateStaticParams = handler.generateStaticParams;
