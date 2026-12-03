import { STATIC_TWINS } from "@/lib/dualmark";
import { pageMetadata } from "@/lib/seo";

type DashboardPath = Exclude<(typeof STATIC_TWINS)[number]["path"], "/">;

/** Metadata for a dashboard page; its description is the one the page list (llms.txt) already uses. */
export function dashboardMetadata(path: DashboardPath, title: string) {
  const page = STATIC_TWINS.find((p) => p.path === path)!;
  return pageMetadata(path, title, `${page.description}. From one full run of the Tessera task pipeline.`);
}
