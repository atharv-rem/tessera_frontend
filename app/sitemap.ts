import type { MetadataRoute } from "next";
import { SITE_URL, STATIC_TWINS } from "@/lib/dualmark";
import { candidates } from "./dashboard/_lib/tessera";

/** Every HTML page: the static ones plus one per candidate task. No dates: the site has no per-page change record. */
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [...STATIC_TWINS.map((p) => p.path), ...candidates().map((c) => `/dashboard/tasks/${c.short}`)];
  return paths.map((path) => ({ url: path === "/" ? SITE_URL : `${SITE_URL}${path}` }));
}
