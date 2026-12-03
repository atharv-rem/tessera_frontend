// Downloads the files the homepage's repo window shows from the Tessera repo
// on GitHub, pinned to one commit. Each file is saved under public/repo-window/
// by its index (dotfiles and odd extensions then serve like any text file),
// and data/repo-window.json lists the paths, so the tree is built on the server
// and a file's code is fetched only when it is opened.
// Usage: npm run sync:repo-window  (set TESSERA_REF to pin a branch or commit)
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const REPO = "AthulRm18/Tessera";
const ref = process.env.TESSERA_REF ?? "HEAD";

/** The files worth reading: the pipeline, its tests and docs, and the tasks it produced. */
const INCLUDE = [
  /^(README|AGENTS|PLAN|MANUAL_STEPS)\.md$/,
  /^(config\.yaml|pyproject\.toml|\.env\.example|\.gitignore)$/,
  /^factory\/[^/]+\.py$/,
  /^tests\/[^/]+\.py$/,
  /^docs\/[^/]+\.md$/,
  /^scripts\/[^/]+\.(sh|py)$/,
  /^configs\/[^/]+\.yaml$/,
  /^samples\/task_[^/]+\/.+/,
  /^evidence\/(coverage_table|distinctness_matrix)\.json$/,
  /^evidence\/task_[^/]+\/task_metadata\.json$/,
  /^assets\/brand\.json$/,
];
/** Bigger files would be slow to highlight in a small window. */
const MAX_BYTES = 120_000;

async function json(url) {
  const res = await fetch(url, { headers: { Accept: "application/vnd.github+json" } });
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${url}`);
  return res.json();
}

const { sha } = await json(`https://api.github.com/repos/${REPO}/commits/${ref}`);
const { tree, truncated } = await json(`https://api.github.com/repos/${REPO}/git/trees/${sha}?recursive=1`);
if (truncated) throw new Error("GitHub truncated the file listing");

const paths = tree
  .filter((e) => e.type === "blob" && e.size <= MAX_BYTES && INCLUDE.some((re) => re.test(e.path)))
  .map((e) => e.path)
  .sort();

const out = resolve("public/repo-window");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const files = [];
for (const [i, path] of paths.entries()) {
  const res = await fetch(`https://raw.githubusercontent.com/${REPO}/${sha}/${path}`);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}: ${path}`);
  const src = `/repo-window/${i}.txt`;
  writeFileSync(resolve(`public${src}`), Buffer.from(await res.arrayBuffer()));
  files.push({ path, src });
}

writeFileSync(
  resolve("data/repo-window.json"),
  JSON.stringify({ repo: REPO, commit: sha, files }, null, 2) + "\n"
);
console.log(`Saved ${files.length} files from ${REPO} @ ${sha.slice(0, 7)}`);
