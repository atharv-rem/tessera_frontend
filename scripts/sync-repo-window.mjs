// Copies the files the homepage's repo window shows from a local clone of the
// Tessera repo, and cuts the terminal's transcript out of a real log in it.
//  - public/repo-window/<n>.txt   one file each, served as plain text
//  - data/repo-window.json        the paths in tree order, and the commit
//  - data/terminal-session.json   [{ cmd, output[] }], lines copied verbatim
// Rerun: TESSERA_DIR=../Tessera npm run sync:repo-window   (TESSERA_DIR defaults to ../Tessera)
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const SRC = resolve(process.env.TESSERA_DIR ?? "../Tessera");
const T001 = "samples/task_001_types_parameter_va";

/** Shown in this order; the tree keeps it (presorted). */
const FILES = [
  "factory/cli.py",
  "factory/planner.py",
  "factory/generator.py",
  "factory/gates.py",
  "factory/gates_advanced.py",
  "factory/verify.py",
  "factory/packager.py",
  "factory/llm.py",
  "factory/schemas.py",
  "configs/click.yaml",
  `${T001}/instruction.md`,
  `${T001}/task.toml`,
  `${T001}/tests/feature/test_choice_aliases.py`,
  `${T001}/tests/fail_to_pass.json`,
  `${T001}/tests/pass_to_pass.json`,
  `${T001}/tests/grade.py`,
  `${T001}/tests/test.sh`,
  `${T001}/solution/reference.patch`,
  `${T001}/environment/Dockerfile`,
  "evidence/distinctness_matrix.json",
  "evidence/fairness_check.json",
  "tests/test_gates.py",
];

/* ---- secret check: refuse to copy anything that looks like a key ---------- */

const SECRET_PATTERNS = [
  /sk-[A-Za-z0-9_-]{20,}/,
  /AKIA[0-9A-Z]{16}/,
  /gh[pousr]_[A-Za-z0-9]{30,}/,
  /AIza[0-9A-Za-z_-]{30,}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
];
/** Values of secret-looking keys in Tessera's .env (never printed), so none can leak
    into the site. Model names and the like are left out: the code names them too. */
const envValues = existsSync(resolve(SRC, ".env"))
  ? readFileSync(resolve(SRC, ".env"), "utf8")
      .split(/\r?\n/)
      .map((l) => l.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*["']?(.*?)["']?\s*$/))
      .filter((m) => m && /KEY|SECRET|TOKEN|PASS|AUTH|CREDENTIAL/i.test(m[1]) && m[2].length >= 8)
      .map((m) => m[2])
  : [];

function assertNoSecrets(path, text) {
  const hit = SECRET_PATTERNS.find((re) => re.test(text));
  if (hit) throw new Error(`${path} matches secret pattern ${hit}; not copied`);
  if (envValues.some((v) => text.includes(v))) throw new Error(`${path} contains a value from .env; not copied`);
}

/* ---- files ----------------------------------------------------------------- */

// Everything is read and checked before the old copies are removed.
const contents = FILES.map((path) => {
  const bytes = readFileSync(resolve(SRC, path));
  assertNoSecrets(path, bytes.toString("utf8"));
  return bytes;
});

const out = resolve("public/repo-window");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });

const files = FILES.map((path, i) => {
  const src = `/repo-window/${i}.txt`;
  writeFileSync(resolve(`public${src}`), contents[i]);
  return { path, src };
});

const commit = execFileSync("git", ["-C", SRC, "rev-parse", "HEAD"], { encoding: "utf8" }).trim();
writeFileSync(
  resolve("data/repo-window.json"),
  JSON.stringify({ repo: "AthulRm18/Tessera", commit, files }, null, 2) + "\n"
);

/* ---- terminal transcript ----------------------------------------------------
   Each command's output is its step in the clean-container log. Parts are kept
   by exact line ranges; a gap between kept ranges becomes one "…" line. */

const LOG = "evidence/clean_container/verify_2026-12-03_main_9cbbd03.log";
const CUT = "…";
const log = readFileSync(resolve(SRC, LOG), "utf8").split(/\r?\n/);

/** The lines between `=== [Ns] <step>` and the next `===` header, without trailing blanks. */
function step(name) {
  const start = log.findIndex((l) => /^=== \[\d+s\] /.test(l) && l.replace(/^=== \[\d+s\] /, "") === name);
  if (start < 0) throw new Error(`step not in log: ${name}`);
  let end = log.findIndex((l, i) => i > start && l.startsWith("=== ["));
  if (end < 0) end = log.length;
  const lines = log.slice(start + 1, end);
  while (lines.length && lines.at(-1).trim() === "") lines.pop();
  return lines;
}

/** Keeps the lines from each `from` line through each `to` line (inclusive), "…" between. */
function keep(lines, ranges) {
  const outLines = [];
  let last = -1;
  for (const [from, to] of ranges) {
    const a = lines.findIndex((l, i) => i > last && l.includes(from));
    const b = to === null ? lines.length - 1 : lines.findIndex((l, i) => i >= a && l.includes(to));
    if (a < 0 || b < 0) throw new Error(`range not found: ${from} … ${to}`);
    if (last >= 0 && a > last + 1) outLines.push(CUT);
    outLines.push(...lines.slice(a, b + 1));
    last = b;
  }
  if (last < lines.length - 1) outLines.push(CUT);
  return outLines;
}

const session = [
  { cmd: "uv run tessera doctor", output: step("tessera doctor") },
  { cmd: "uv run pytest tests/ -q", output: step("pytest") },
  {
    // The log ran verify on all of samples/; only task_001's block and the summary are kept.
    cmd: "uv run tessera verify samples/",
    output: keep(step("tessera verify samples/ (Harbor nop + oracle in Docker)"), [
      ["config: config.yaml", "successfully CONTAINER-VERIFIED"],
      ["Verification Summary (5 packages)", null],
    ]),
  },
];

for (const { cmd, output } of session) {
  for (const line of output) if (line !== CUT && !log.includes(line)) throw new Error(`not verbatim: ${line}`);
  assertNoSecrets(cmd, output.join("\n"));
}

writeFileSync(
  resolve("data/terminal-session.json"),
  JSON.stringify({ source: LOG, commit, commands: session }, null, 2) + "\n"
);

console.log(`Copied ${files.length} files and ${session.length} commands from ${SRC} @ ${commit.slice(0, 7)}`);
