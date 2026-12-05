/**
 * Markdown twins. proxy.ts rewrites `/x.md`, and requests from AI agents for
 * `/x`, to `/md/x`; this handler renders them. Prerendered at build time.
 *
 * No `export const dynamic`: it is removed under cacheComponents, and
 * generateStaticParams is enough to prerender every twin.
 *
 * A path with no twin (including an unknown task id) gets a 404 with a
 * markdown body that points to /llms.txt, not Dualmark's plain "Not Found".
 */
import { createDualmarkRouteHandler } from "@dualmark/nextjs";
import { notFoundResponse } from "@/lib/agent-text";
import { SITE_URL } from "@/lib/dualmark";
import { parameterizedRoutes, staticPages } from "@/lib/markdown-twins";
import { candidates } from "@/app/dashboard/_lib/tessera";

const handler = createDualmarkRouteHandler({
  siteUrl: SITE_URL,
  staticPages,
  parameterizedRoutes,
});

type Ctx = { params: Promise<{ path: string[] }> };

export async function GET(req: Request, ctx: Ctx) {
  const parts = (await ctx.params).path ?? [];
  const asked = parts.length === 1 && parts[0] === "index" ? "/" : `/${parts.join("/")}`;
  const unknownTask =
    parts.length === 3 && parts[0] === "dashboard" && parts[1] === "tasks" && !candidates().some((c) => c.short === parts[2]);
  if (unknownTask) return notFoundResponse(SITE_URL, asked);
  const res = await handler.GET(req, ctx);
  return res.status === 404 ? notFoundResponse(SITE_URL, asked) : res;
}

export const generateStaticParams = handler.generateStaticParams;
