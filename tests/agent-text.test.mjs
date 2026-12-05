// Unit tests for lib/agent-text.ts. Run with `npm test` (Node 22.18+ strips the types).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CONTENT_SIGNAL, notFoundMarkdown, notFoundResponse, robotsTxt, whenToUse } from "../lib/agent-text.ts";

const SITE = "https://tessera.atharv.site";

test("robots.txt carries a Content-Signal inside the * group", () => {
  const lines = robotsTxt(SITE).split("\n");
  const ua = lines.indexOf("User-Agent: *");
  const signal = lines.indexOf(`Content-Signal: ${CONTENT_SIGNAL}`);
  assert.ok(ua >= 0 && signal === ua + 1, "Content-Signal must follow User-Agent: *");
  assert.match(CONTENT_SIGNAL, /^(?:(?:search|ai-input|ai-train)=(?:yes|no)(?:, |$))+$/);
  for (const key of ["search", "ai-input", "ai-train"]) assert.match(CONTENT_SIGNAL, new RegExp(`${key}=(yes|no)`));
  assert.ok(lines.includes(`Sitemap: ${SITE}/sitemap.xml`));
  assert.ok(lines.includes("Allow: /"));
});

test("markdown 404 is a 404 with a markdown body that links to llms.txt", async () => {
  const res = notFoundResponse(SITE, "/nope");
  assert.equal(res.status, 404);
  assert.match(res.headers.get("content-type"), /^text\/markdown/);
  const body = await res.text();
  assert.equal(body, notFoundMarkdown(SITE, "/nope"));
  assert.ok(body.startsWith("# Page not found"));
  assert.ok(body.length >= 20);
  assert.ok(body.includes("`/nope`"));
  assert.ok(body.includes(`(${SITE}/llms.txt)`));
});

test("llms.txt When to use section names use cases and links", () => {
  const s = whenToUse(SITE);
  assert.equal(s.title, "When to use");
  assert.match(s.description, /Use it to:/);
  assert.match(s.description, /Do not use it/);
  assert.ok(s.links.length > 0);
  for (const l of s.links) assert.ok(l.href.startsWith(`${SITE}/`) && l.href.endsWith(".md"), l.href);
});

test("production domain is the default SITE_URL", () => {
  const src = readFileSync(new URL("../lib/dualmark.ts", import.meta.url), "utf8");
  assert.match(src, /process\.env\.SITE_URL \?\? "https:\/\/tessera\.atharv\.site"/);
});

test("task instruction sheet headings sit under the section h2 (h3, h4)", () => {
  const src = readFileSync(new URL("../app/_home/task-views.tsx", import.meta.url), "utf8");
  assert.match(src, /h2: [^\n]*<h3 /);
  assert.match(src, /h3: [^\n]*<h4 /);
  assert.doesNotMatch(src, /<h[56][ >]/);
});

test("repo window's file strip is not a tablist (it holds non-tab buttons)", () => {
  const src = readFileSync(new URL("../app/_home/repo-window.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(src, /role="tab(list|panel)?"/);
  assert.match(src, /role="group" aria-label="Open files"/);
  assert.equal((src.match(/aria-current=/g) ?? []).length, 2, "Terminal and each file mark the one on show");
});
