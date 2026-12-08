/**
 * Dualmark settings shared by next.config.ts, proxy.ts and the markdown route
 * handler. Kept free of data imports so proxy.ts stays small.
 *
 * Used for absolute links in /llms.txt. Defaults to production; set SITE_URL
 * (no trailing slash) to point somewhere else.
 */
export const SITE_URL = (process.env.SITE_URL ?? "https://tessera.atharv.site").replace(/\/+$/, "");

/** Pages that have a markdown twin. Every HTML page needs one: AI bots are sent to the twin. */
export const STATIC_TWINS = [
  { path: "/", title: "Tessera", description: "What Tessera is and how its pipeline works" },
  { path: "/dashboard", title: "Overview", description: "Headline numbers for the run, the funnel, and every task" },
  { path: "/dashboard/candidates", title: "Candidates", description: "Every task the pipeline wrote, accepted or not" },
  { path: "/dashboard/accepted", title: "Accepted", description: "Tasks that passed every check" },
  { path: "/dashboard/rejected", title: "Rejected", description: "Tasks that were rejected, and why" },
  { path: "/dashboard/gates", title: "Checks", description: "Each check, what it shows, and how many tasks it stopped" },
  { path: "/dashboard/variety", title: "Variety", description: "Distinctness matrix, behaviour axes and coverage plan" },
  { path: "/dashboard/timeline", title: "Run timeline", description: "Wall time per candidate and every model call, in order" },
  { path: "/dashboard/claims", title: "Claims audit", description: "README numbers recomputed from the evidence files" },
  { path: "/dashboard/mutations", title: "Planted bugs", description: "Every planted bug (mutant) per accepted task, and whether the tests caught it" },
  { path: "/dashboard/log", title: "Run log", description: "The pipeline's console output for the run, with repairs and checks" },
  { path: "/dashboard/cost", title: "Cost & models", description: "Calls, tokens and cost per model" },
  { path: "/dashboard/reproduce", title: "Reproduce", description: "How to check every accepted task yourself" },
  { path: "/dashboard/terminal", title: "Terminal", description: "The clean-container check, one command at a time, with the output each printed in a recorded run" },
] as const;

/** "/" -> "/index.md", "/dashboard" -> "/dashboard.md" */
export const mdPath = (path: string) => (path === "/" ? "/index.md" : `${path}.md`);
