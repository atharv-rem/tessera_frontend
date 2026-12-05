/**
 * Plain text served to crawlers and AI agents: robots.txt, the markdown 404
 * and the "When to use" part of /llms.txt. No imports, so the tests in
 * tests/ can load it with plain Node.
 */

/**
 * Content Signals (https://contentsignals.org/): the site is meant to be found
 * and quoted, so search and ai-input are allowed; training is not.
 */
export const CONTENT_SIGNAL = "search=yes, ai-input=yes, ai-train=no";

export function robotsTxt(siteUrl: string): string {
  return [
    "User-Agent: *",
    `Content-Signal: ${CONTENT_SIGNAL}`,
    "Allow: /",
    "",
    `Host: ${siteUrl}`,
    `Sitemap: ${siteUrl}/sitemap.xml`,
    "",
  ].join("\n");
}

/** Body for a markdown twin that does not exist. `path` is the page asked for, e.g. "/foo". */
export function notFoundMarkdown(siteUrl: string, path: string): string {
  return [
    "# Page not found",
    "",
    `There is no page at \`${path}\` on Tessera.`,
    "",
    `- [llms.txt](${siteUrl}/llms.txt): every page and task, with a markdown link for each`,
    `- [Home](${siteUrl}/index.md): what Tessera is and how its pipeline works`,
    `- [Overview](${siteUrl}/dashboard.md): headline numbers for the run`,
    `- [Sitemap](${siteUrl}/sitemap.xml)`,
    "",
  ].join("\n");
}

export function notFoundResponse(siteUrl: string, path: string): Response {
  return new Response(notFoundMarkdown(siteUrl, path), {
    status: 404,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "X-Robots-Tag": "noindex",
      "Cache-Control": "public, max-age=0, must-revalidate",
    },
  });
}

/** The "When to use" section of /llms.txt. */
export function whenToUse(siteUrl: string) {
  return {
    title: "When to use",
    description: [
      "This site is read-only evidence for one Tessera pipeline run. It has no API to call: fetch the markdown pages below.",
      "",
      "Use it to:",
      "- check how Tessera decides a generated coding task is valid (the checks, and how many tasks each one stopped);",
      "- confirm a number Tessera states, against the evidence files it was computed from;",
      "- read one task in full (instruction, tests, reference solution and planted bugs) and see why it was accepted or rejected;",
      "- re-run the checks on every accepted task with one command (Linux or WSL2 and Docker), or download one task's package from /packages/<task_id>.zip.",
      "",
      "Do not use it for tasks from other repos or runs: it covers one run only. The pipeline's source is at https://github.com/AthulRm18/Tessera.",
    ].join("\n"),
    links: [
      { title: "Checks", href: `${siteUrl}/dashboard/gates.md`, description: "How a task is judged valid" },
      { title: "Claims audit", href: `${siteUrl}/dashboard/claims.md`, description: "Every stated number, recomputed" },
      { title: "Reproduce", href: `${siteUrl}/dashboard/reproduce.md`, description: "The one-command check, and its history" },
    ],
  };
}
