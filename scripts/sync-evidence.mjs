// Copies the evidence the site reads from a local Tessera checkout, so every
// number on the landing page and the dashboard comes from the files the
// pipeline wrote. Paths under data/tessera/ mirror the Tessera repo.
// Usage: npm run sync:evidence  (set TESSERA_REPO if the repo is not at ../Tessera)
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { execFileSync } from "node:child_process";

const repo = resolve(process.env.TESSERA_REPO ?? "../Tessera");
const out = resolve("data/tessera");
const RUN = "evidence/runs/batch3";

const copied = [];
function copy(rel, { optional = false } = {}) {
  const from = join(repo, rel);
  if (!existsSync(from)) {
    if (optional) return;
    throw new Error(`Missing in the Tessera repo: ${rel}`);
  }
  const to = join(out, rel);
  mkdirSync(dirname(to), { recursive: true });
  cpSync(from, to);
  copied.push(rel);
}
const list = (rel) => readdirSync(join(repo, rel));

rmSync(out, { recursive: true, force: true });

// The run, and the files that describe it. run.log is the pipeline's console
// output; the Run log page, the timeline and the repair histories quote it.
for (const f of ["run_summary.json", "ledger.json", "coverage_grid.json", "run.log"]) copy(`${RUN}/${f}`);
// The earlier runs' summaries: `tessera report`, which the Terminal page's menu shows, lists every one.
copy("evidence/runs/batch2/run_summary.json", { optional: true });
copy("evidence/runs/batch1/run/run_summary.json", { optional: true });
for (const f of ["README.md", "MANUAL_STEPS.md", "config.yaml", "pyproject.toml", "docs/MODELS.md", "docs/LIMITATIONS.md", "docs/TECHNICAL_EXPLANATION.md"]) copy(f);
copy("evidence/distinctness_matrix.json");
for (const f of list("evidence/clean_container")) copy(`evidence/clean_container/${f}`);

const summary = JSON.parse(readFileSync(join(repo, RUN, "run_summary.json"), "utf8"));

for (const task of summary.accepted_tasks) {
  copy(`evidence/${task}/validation_report.json`);
  copy(`evidence/${task}/task_metadata.json`);
  for (const agent of ["nop", "oracle"]) {
    copy(`evidence/harbor/${task}/${agent}/reward.txt`);
    copy(`evidence/harbor/${task}/${agent}/grading_summary.json`);
  }
  // The whole Harbor package, so the site can offer it as a download.
  const s = `samples/${task}`;
  for (const f of [
    "instruction.md",
    "task.toml",
    "environment/Dockerfile",
    "solution/reference.patch",
    "solution/solve.sh",
    "tests/fail_to_pass.json",
    "tests/pass_to_pass.json",
    "tests/grade.py",
    "tests/test.sh",
  ])
    copy(`${s}/${f}`);
  for (const f of list(`${s}/tests/feature`)) if (f.endsWith(".py")) copy(`${s}/tests/feature/${f}`);
}
for (const task of summary.rejected_tasks) {
  for (const f of ["rejected.json", "validation_report.json", "requirements.md", "reference.patch"]) {
    copy(`evidence/rejected/${task}/${f}`, { optional: f.endsWith(".md") || f.endsWith(".patch") });
  }
}

// A listing of the whole evidence folder, for the tree on the Reproduce page.
function walk(rel) {
  return readdirSync(join(repo, rel))
    .sort()
    .map((name) => {
      const path = `${rel}/${name}`;
      return statSync(join(repo, path)).isDirectory()
        ? { name, path, children: walk(path) }
        : { name, path };
    });
}
const commit = execFileSync("git", ["-C", repo, "rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
writeFileSync(join(out, "evidence-tree.json"), JSON.stringify({ commit, tree: walk("evidence") }));

// The landing page reads the same run summary from its original path.
mkdirSync(resolve("data/batch3"), { recursive: true });
cpSync(join(repo, RUN, "run_summary.json"), resolve("data/batch3/run_summary.json"));

console.log(`Copied ${copied.length} files from ${repo} @ ${commit} into ${relative(process.cwd(), out)}`);
