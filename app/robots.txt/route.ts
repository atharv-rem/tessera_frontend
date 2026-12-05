/**
 * robots.txt as a route handler, not app/robots.ts: Next's Robots type has no
 * field for the Content-Signal directive.
 */
import { robotsTxt } from "@/lib/agent-text";
import { SITE_URL } from "@/lib/dualmark";

export function GET() {
  return new Response(robotsTxt(SITE_URL), {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
