/**
 * Everything the homepage shows about the run, computed at build time from
 * data/tessera/. Nothing here is typed by hand except which task and which
 * requirement to feature (SHOWCASE), and the build fails if those are missing.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { claims } from "@/app/dashboard/_lib/claims";
import { plainReason } from "@/app/dashboard/_lib/reasons";
import { logLines, logTaskSummary, repairsFor } from "@/app/dashboard/_lib/run-log";
import { candidates, ledger, runMeta, shortId, taskDetail, tesseraRepoUrl } from "@/app/dashboard/_lib/tessera";

/** The task and requirement the "Inside one task" section features. */
const SHOWCASE = { task: "task_003", ac: "AC2" } as const;

const read = (rel: string) => readFileSync(join(process.cwd(), "data", "tessera", rel), "utf8").replace(/\r\n/g, "\n");

export type Proof = { value: number; prefix?: string; suffix?: string; decimals?: number; label: string; href: string; hrefLabel: string };

/** The counter puts its suffix in an inline-block, which drops ordinary leading spaces. */
const nb = (s: string) => s.replace(/ /g, "\u00a0");

export function proofNumbers(): Proof[] {
  const all = candidates();
  const accepted = all.filter((c) => c.status === "accepted");
  const killed = accepted.reduce((n, c) => n + (c.mutants?.killed ?? 0), 0);
  const mutants = accepted.reduce((n, c) => n + (c.mutants?.total ?? 0), 0);
  const harborOk = accepted.filter((c) => c.harbor?.nop === 0 && c.harbor?.oracle === 1).length;
  const solved = accepted.filter((c) => c.g7?.reward === 1 && c.g7.attempts === 1).length;
  const cost = ledger().total_cost_usd;
  const wall = runMeta().wallTimeS;
  return [
    { value: accepted.length, suffix: nb(` of ${all.length}`), label: "candidate tasks accepted", href: "/dashboard/candidates", hrefLabel: "See every candidate" },
    { value: killed, suffix: nb(` of ${mutants}`), label: "planted bugs caught by the tests", href: "/dashboard/mutations", hrefLabel: "Open the mutation explorer" },
    { value: harborOk, suffix: nb(` of ${accepted.length}`), label: "pass Harbor: nop 0.0, oracle 1.0", href: "/dashboard/reproduce", hrefLabel: "Check it yourself" },
    { value: solved, suffix: nb(` of ${accepted.length}`), label: "solved blind on the first try", href: "/dashboard/accepted", hrefLabel: "See the accepted tasks" },
    { value: Number(cost.toFixed(2)), prefix: "$", decimals: 2, label: `for the whole run (est. $${cost.toFixed(4)})`, href: "/dashboard/cost", hrefLabel: "See cost by model" },
    { value: Math.floor(wall / 60), suffix: nb(` min ${Math.round(wall % 60)} s`), label: "wall time, start to finish", href: "/dashboard/timeline", hrefLabel: "See the run timeline" },
  ];
}

/** One square per unit counted: a task, or a planted bug. `ok` fills it in. */
export type Tile = { ok: boolean; title: string; group?: string };

export type Headline = {
  key: string;
  eyebrow: string;
  value: number;
  of: number;
  label: string;
  href: string;
  /** The card's button: what its dashboard page lets you do. */
  action: string;
  tiles: Tile[];
};

/** The homepage metrics board: four headline numbers, each drawn as tiles, and four supporting figures. */
export function metricsBoard() {
  const all = candidates();
  const accepted = all.filter((c) => c.status === "accepted");
  const harborOk = (c: (typeof all)[number]) => c.harbor?.nop === 0 && c.harbor?.oracle === 1;
  const blind = (c: (typeof all)[number]) => c.g7?.reward === 1 && c.g7.attempts === 1;
  const mutantTiles: Tile[] = accepted.flatMap((c) => {
    const m = c.mutants ?? { killed: 0, total: 0 };
    return Array.from({ length: m.total }, (_, i) => ({
      ok: i < m.killed,
      group: c.short,
      title: `${c.short} · planted bug ${i + 1} of ${m.total} · ${i < m.killed ? "caught" : "survived"}`,
    }));
  });

  const headline: Headline[] = [
    {
      key: "accepted",
      eyebrow: "Accepted",
      value: accepted.length,
      of: all.length,
      label: `candidate tasks passed every check. The other ${all.length - accepted.length} were thrown away automatically.`,
      href: "/dashboard/candidates",
      action: "See every candidate",
      tiles: all.map((c) => ({ ok: c.status === "accepted", title: `${c.short} · ${c.title} · ${c.status}` })),
    },
    {
      key: "mutants",
      eyebrow: "Mutation score",
      value: mutantTiles.filter((t) => t.ok).length,
      of: mutantTiles.length,
      label: "planted bugs caught by the generated tests.",
      href: "/dashboard/mutations",
      action: "Open the mutation explorer",
      tiles: mutantTiles,
    },
    {
      key: "harbor",
      eyebrow: "Harbor",
      value: accepted.filter(harborOk).length,
      of: accepted.length,
      label: "score 0.0 with no answer and 1.0 with the reference answer.",
      href: "/dashboard/reproduce",
      action: "Check it yourself",
      tiles: accepted.map((c) => ({
        ok: harborOk(c),
        title: `${c.short} · no answer ${c.harbor?.nop?.toFixed(1) ?? "–"} · reference ${c.harbor?.oracle?.toFixed(1) ?? "–"}`,
      })),
    },
    {
      key: "blind",
      eyebrow: "Solved blind",
      value: accepted.filter(blind).length,
      of: accepted.length,
      label: "solved by a separate model on the first try, from the instruction alone.",
      href: "/dashboard/accepted",
      action: "See the accepted tasks",
      tiles: accepted.map((c) => ({
        ok: blind(c),
        title: `${c.short} · ${blind(c) ? "solved on the first try" : `reward ${c.g7?.reward ?? "–"} in ${c.g7?.attempts ?? "–"} attempts`}`,
      })),
    },
  ];

  const repair = selfRepair();
  const claimList = claims();
  const cost = ledger().total_cost_usd;
  const wall = runMeta().wallTimeS;
  const supporting = [
    { value: `$${cost.toFixed(2)}`, label: "model cost for the whole run", href: "/dashboard/cost" },
    { value: `${Math.floor(wall / 60)}m ${Math.round(wall % 60)}s`, label: "wall time, start to finish", href: "/dashboard/timeline" },
    { value: `${repair.repaired} of ${repair.accepted}`, label: "accepted tasks repaired themselves", href: "/dashboard/log?filter=repairs" },
    {
      value: `${claimList.filter((c) => c.ok).length} of ${claimList.length}`,
      label: "headline claims match the evidence",
      href: "/dashboard/claims",
    },
  ];

  return { headline, supporting };
}

export function selfRepair() {
  const accepted = logTaskSummary().filter((t) => t.accepted);
  return {
    repaired: accepted.filter((t) => t.repairs > 0).length,
    accepted: accepted.length,
    // For the figure: each accepted task and the check (G1 = 0) that first sent it back, or -1.
    tasks: accepted.map((t): [string, number] => {
      const gate = /^G(\d)$/.exec(repairsFor(t.task)[0]?.gate ?? "")?.[1];
      return [shortId(t.task).replace("task_", ""), gate ? Number(gate) - 1 : -1];
    }),
  };
}

/** Longer log lines are cut here, to keep each to one line on a wide screen. */
const LOG_CUT = 100;

/** How many run.log lines the rejection card shows. */
const LOG_LINES = 10;

/**
 * What run.log recorded on the way to a rejection, in file order, blank lines
 * left out. Repairs, their notes and the failures are kept first (the last six);
 * the lines nearest the rejection fill the rest.
 */
function rejectionLog(task: string) {
  const all = logLines().filter((l) => l.task === task);
  const end = all.findIndex((l) => l.kind === "rejected");
  if (end < 0) throw new Error(`Homepage: run.log has no rejection line for ${task}`);
  const lines = all.slice(0, end + 1).filter((l) => l.text.trim());
  /* the heading of the check that was running when it stopped */
  const heading = lines.filter((l) => /^(G\d|Harbor Official)/.test(l.text)).at(-1);
  const story = lines
    .filter(
      (l) =>
        l === heading ||
        l.kind === "repair" ||
        l.kind === "fail" ||
        l.kind === "rejected" ||
        /^\s*(Edit synthesis note|G7 attempt|G7 inconclusive|harbor nop)/.test(l.text),
    )
    .slice(-6);
  const rest = lines.filter((l) => !story.includes(l)).slice(-(LOG_LINES - story.length));
  return [...story, ...rest]
    .sort((x, y) => x.n - y.n)
    .map((l) => ({ n: l.n, text: l.text.length > LOG_CUT ? `${l.text.slice(0, LOG_CUT).trimEnd()} …` : l.text, extra: rest.includes(l) }));
}

/* Some task titles are in Title Case; the list reads them all in sentence case. */
function sentenceCase(title: string) {
  const words = title.split(" ");
  const capital = /^[A-Z][a-z]+$/;
  if (words.filter((w) => capital.test(w)).length <= words.length / 2) return title;
  return words.map((w, i) => (i && capital.test(w) ? w.toLowerCase() : w)).join(" ");
}

export function rejectedCards() {
  return candidates()
    .filter((c) => c.status === "rejected")
    .map((c) => {
      const reason = plainReason(c)!;
      const repairs = repairsFor(c.id);
      const g5 = c.gates.find((g) => g.key === "G5")?.record as { uncovered_criteria?: string[] } | undefined;
      /* Repairs made for an earlier check must not read as attempts at the one that stopped it. */
      const shapeFirst = c.firstFailingGate === "G5" && repairs.length > 0 && repairs.every((r) => r.gate === "Precheck_shape");
      const note = shapeFirst && g5?.uncovered_criteria?.length
        ? `Its ${repairs.length} repairs fixed the shape check, but requirement ${g5.uncovered_criteria.join(", ")} still had no test.`
        : reason.brief;
      return { short: c.short, title: sentenceCase(c.title), reason, note, repairs: c.repairs, log: rejectionLog(c.id) };
    });
}

export type Check = { label: string; status: "passed" | "failed" | "not_run"; detail: string };
export type CheckGroup = { title: string; summary: string; passed: number; checks: Check[] };

type Facts = {
  added_executable_lines?: number;
  actual_files_changed?: string[];
  task_shape?: string;
  violations?: string[];
  evidence?: unknown;
  total?: number;
  n_failed?: number;
  runs?: number;
  suite_after?: { n_passed?: number };
};

/** Every accepted task: its files, and its checks in four groups with what each one recorded. */
export function verifiedTasks() {
  return candidates()
    .filter((c) => c.status === "accepted")
    .map((c) => {
      const t = taskDetail(c.short);
      if (!t?.instruction || !t.patch || !t.tests.length) throw new Error(`Homepage: ${c.short} is missing a file`);
      const record = (key: string) => (c.gates.find((g) => g.key === key)?.record ?? {}) as Facts;
      const g5 = record("G5").evidence as { covered_acs?: string[]; total_acs?: number; test_count?: number } | undefined;
      const solve = record("G7_solver").evidence as { grading?: { solver_model?: string } } | undefined;
      const solver = solve?.grading?.solver_model ?? "separate model";
      const attempts = c.g7?.attempts ?? 0;
      const solved = c.g7?.reward !== 1 ? "not solved" : attempts === 1 ? "solved 1st try" : `solved on try ${attempts}`;
      const clean = (key: string) => (record(key).violations?.length ? record(key).violations!.join("; ") : "no violations");
      const words = (key: string) => (typeof record(key).evidence === "string" ? (record(key).evidence as string) : "");
      const files = record("Precheck_shape").actual_files_changed?.length ?? c.filesChanged.length;
      const stillPass = record("G3").suite_after?.n_passed ?? c.g7?.p2pTotal ?? 0;
      const base = record("Precheck_base_ratio");

      const detail: Record<string, string> = {
        Precheck_patch: `${record("Precheck_patch").added_executable_lines} executable lines under src/`,
        Precheck_shape: `${files} source file${files === 1 ? "" : "s"} · ${c.shape}`,
        Precheck_hygiene: clean("Precheck_hygiene"),
        Precheck_interface: clean("Precheck_interface"),
        G1: words("G1"),
        Precheck_base_ratio: `${base.n_failed} of ${base.total} feature tests fail without the patch`,
        G5: `${g5?.covered_acs?.length} of ${g5?.total_acs} requirements covered by ${g5?.test_count} tests`,
        G2: words("G2"),
        G3: `${stillPass.toLocaleString("en-US")} existing Click tests still pass`,
        G4: `${record("G4").runs} identical runs`,
        G6: `${c.mutants?.killed} of ${c.mutants?.total} planted bugs caught`,
        Harbor_official: `no answer ${c.harbor?.nop?.toFixed(1)}, reference answer ${c.harbor?.oracle?.toFixed(1)}`,
        N1_upstream_novelty: "feature tests fail on upstream Click",
        G7_solver: `${c.g7?.f2pPassed}/${c.g7?.f2pTotal} feature tests pass, ${c.g7?.regressions} regressions`,
      };
      const group = (title: string, summary: string, keys: string[]): CheckGroup => {
        const checks = c.gates.filter((g) => keys.includes(g.key)).map((g) => ({ label: g.label, status: g.status, detail: detail[g.key] }));
        return { title, summary, checks, passed: checks.filter((k) => k.status === "passed").length };
      };

      return {
        short: c.short,
        title: c.title,
        instruction: t.instruction.markdown,
        tests: t.tests,
        patch: t.patch,
        added: t.patch.split("\n").filter((l) => l.startsWith("+") && !l.startsWith("+++")).length,
        passed: c.gates.filter((g) => g.status === "passed").length,
        total: c.gates.length,
        groups: [
          group("Prechecks & Hygiene", "Patch, shape, test hygiene and interface", ["Precheck_patch", "Precheck_shape", "Precheck_hygiene", "Precheck_interface"]),
          group("Apply, Coverage & Regressions", `G1–G5 · ${stillPass.toLocaleString("en-US")} Click tests`, ["G1", "Precheck_base_ratio", "G5", "G2", "G3", "G4"]),
          group(
            "Container & Novelty",
            `G6 ${c.mutants?.killed}/${c.mutants?.total} · Harbor ${c.harbor?.nop?.toFixed(1)}→${c.harbor?.oracle?.toFixed(1)} · N1`,
            ["G6", "Harbor_official", "N1_upstream_novelty"],
          ),
          group("Blind Solver", `${solver} · ${solved}`, ["G7_solver"]),
        ],
      };
    });
}

/** The task the section opens on. */
export const featuredTask: string = SHOWCASE.task;

export function showcase() {
  const t = taskDetail(SHOWCASE.task);
  if (!t || t.candidate.status !== "accepted") throw new Error(`Homepage showcase: ${SHOWCASE.task} is not an accepted task`);
  const md = t.instruction!.markdown;
  const title = /^#\s+(.+)$/m.exec(md)?.[1] ?? t.candidate.title;
  // First paragraph under "## Problem Description".
  const problem = /^##\s+Problem Description\s*\n+([\s\S]*?)\n\s*\n/m.exec(md)?.[1]?.trim();
  const ac = new RegExp(`^- \\*\\*${SHOWCASE.ac}\\*\\*:.*$`, "m").exec(md)?.[0];
  const row = t.acceptance.find((a) => a.id === SHOWCASE.ac);
  const testName = row?.tests[0];
  const file = t.tests.find((f) => testName && f.contents.includes(`def ${testName}(`));
  if (!problem || !ac || !testName || !file) throw new Error(`Homepage showcase: could not find ${SHOWCASE.ac} and its test in ${SHOWCASE.task}`);

  // The test function: its "# AC" tag, the def line, and its body up to the next blank-line gap before a top-level line.
  const lines = file.contents.split("\n");
  const def = lines.findIndex((l) => l.startsWith(`def ${testName}(`));
  let end = def + 1;
  while (end < lines.length && (lines[end] === "" || /^\s/.test(lines[end]))) end++;
  while (end > def && lines[end - 1].trim() === "") end--;
  const MAX = 16;
  const body = lines.slice(def - 1, end);
  return {
    short: t.candidate.short,
    title,
    instruction: { problem, ac },
    test: {
      file: file.name,
      name: testName,
      code: body.slice(0, MAX).join("\n"),
      more: Math.max(0, body.length - MAX),
      testsForAc: row!.tests.length,
    },
    gates: t.candidate.gates.map((g) => ({ key: g.key, label: g.label, status: g.status })),
  };
}

/** The claims the homepage lists: a short name for each, and the field in validation_report.json it comes from. */
const SHOWN_CLAIMS = [
  { id: "mutants", label: "Planted bugs caught", field: "gates.G6.evidence.outcomes[].killed" },
  { id: "g7", label: "Solved blind, first try", field: "gates.G7_solver.evidence.grading.reward" },
  { id: "regressions", label: "Existing tests still pass", field: "gates.G7_solver.evidence.grading.pass_to_pass_total" },
];

export function claimsBand() {
  const list = claims();
  const show = (v: unknown) => (v == null ? "could not recompute" : String(v).replace(/\d{4,}/g, (n) => Number(n).toLocaleString("en-US")));
  return {
    total: list.length,
    matched: list.filter((c) => c.ok).length,
    allOk: list.every((c) => c.ok),
    rows: SHOWN_CLAIMS.map((row) => {
      const claim = list.find((c) => c.id === row.id);
      if (!claim) throw new Error(`Homepage: no claim "${row.id}"`);
      return { ...row, ok: claim.ok, stated: show(claim.stated), found: show(claim.recomputed) };
    }),
  };
}

/**
 * The evidence bento under the headline results: seven figures, each with the
 * data its drawing needs, and whether the claim it backs was recomputed intact.
 */
export function evidenceBento() {
  const list = claims();
  const claim = (id: string) => {
    const c = list.find((k) => k.id === id);
    if (!c) throw new Error(`Homepage: no claim "${id}"`);
    return c;
  };
  const accepted = candidates().filter((c) => c.status === "accepted");
  const l = ledger();
  const byModel = new Map<string, number>();
  for (const e of l.entries) byModel.set(e.model, (byModel.get(e.model) ?? 0) + e.cost_usd);
  const wall = runMeta().wallTimeS;
  const repair = selfRepair();
  const regressions = claim("regressions");
  const p2p = Math.max(0, ...accepted.map((c) => c.g7?.p2pTotal ?? 0));

  return {
    total: list.length,
    matched: list.filter((c) => c.ok).length,
    mutants: {
      ok: claim("mutants").ok,
      value: String(claim("mutants").recomputed ?? "could not recompute"),
      points: accepted.flatMap((c) => {
        const m = c.mutants ?? { killed: 0, total: 0 };
        return Array.from({ length: m.total }, (_, i) => ({ ok: i < m.killed, title: `${c.short}: planted bug ${i + 1} of ${m.total}, ${i < m.killed ? "caught" : "survived"}` }));
      }),
    },
    cost: {
      ok: claim("cost").ok,
      value: `$${l.total_cost_usd.toFixed(2)}`,
      calls: l.entries.length,
      models: [...byModel].map(([model, usd]) => ({ model, usd })).sort((a, b) => b.usd - a.usd),
    },
    wall: {
      ok: claim("wall_time").ok,
      seconds: wall,
      value: `${Math.floor(wall / 60)}m ${Math.round(wall % 60)}s`,
    },
    claims: list.map((c) => ({ id: c.id, claim: c.claim, ok: c.ok })),
    repaired: { ok: claim("repaired").ok, ...repair },
    blind: {
      ok: claim("g7").ok,
      value: String(claim("g7").recomputed ?? "could not recompute"),
      tasks: accepted.map((c) => ({ short: c.short, title: sentenceCase(c.title), attempts: c.g7?.attempts ?? 0, solved: c.g7?.reward === 1 })),
    },
    regressions: {
      ok: regressions.ok,
      value: String(regressions.recomputed ?? "could not recompute").replace(/\d{4,}/g, (n) => Number(n).toLocaleString("en-US")),
      tests: p2p,
      tasks: accepted.length,
    },
  };
}

export type EvidenceBento = ReturnType<typeof evidenceBento>;

export function closing() {
  const license = /^license\s*=\s*\{\s*text\s*=\s*"([^"]+)"/m.exec(read("pyproject.toml"))?.[1] ?? null;
  // "<b>Innodata Frontier AI Hackathon 2026 · Track 1</b>" in the README header.
  const event = /<b>([^<]*Hackathon[^<]*)<\/b>/.exec(read("README.md"))?.[1] ?? null;
  return { repo: tesseraRepoUrl(), license, event };
}
