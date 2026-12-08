/**
 * Reads the Tessera evidence copied into data/tessera/ by `npm run sync:evidence`.
 * Server only: every page reads it at build time, so nothing here is typed by hand.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { TERMINAL_RUN, type ReplayRun } from "./check-steps";

const ROOT = join(process.cwd(), "data", "tessera");
const RUN = "evidence/runs/batch3";

const cache = new Map<string, unknown>();
function text(rel: string): string {
  const key = `t:${rel}`;
  if (!cache.has(key)) cache.set(key, readFileSync(join(ROOT, rel), "utf8").replace(/\r\n/g, "\n"));
  return cache.get(key) as string;
}
function json<T = unknown>(rel: string): T {
  const key = `j:${rel}`;
  if (!cache.has(key)) cache.set(key, JSON.parse(text(rel)));
  return cache.get(key) as T;
}
/**
 * Runs `fn` once and reuses the result. The evidence is read at build time and
 * never changes during a build, so every prerendered page can share one copy.
 */
export function once<T>(fn: () => T): () => T {
  let done = false;
  let value: T;
  return () => {
    if (!done) {
      value = fn();
      done = true;
    }
    return value;
  };
}
const has = (rel: string) => existsSync(join(ROOT, rel));
const files = (rel: string) => (has(rel) ? readdirSync(join(ROOT, rel)).sort() : []);

/* ---------------------------------------------------------------- run */

type RunSummary = {
  run_id: string;
  base_commit: string;
  accepted: number;
  rejected: number;
  accepted_tasks: string[];
  rejected_tasks: string[];
  rejected_reasons: Record<string, string>;
  coverage_table: { task_id: string; behaviour_axis: string; module: string }[];
  wall_time_s: number;
  total_calls: number;
  cache_hits: number;
  total_input_tokens: number;
  total_output_tokens: number;
  total_tokens: number;
  estimated_cost_usd: number;
};
export const summary = () => json<RunSummary>(`${RUN}/run_summary.json`);

export type LedgerEntry = {
  model: string;
  input_tokens: number;
  output_tokens: number;
  cost_usd: number;
  cache_hit: boolean;
  duration_s: number;
  /** Short hash of the prompt. The ledger has no field that names the task a call was for. */
  prompt_hash?: string;
  mock?: boolean;
};
type Ledger = {
  total_calls: number;
  cache_hits: number;
  total_input_tokens: number;
  total_output_tokens: number;
  total_cost_usd: number;
  entries: LedgerEntry[];
};
export const ledger = () => json<Ledger>(`${RUN}/ledger.json`);

export type CoveragePlan = {
  plan_id: string;
  module: string;
  behaviour_axis: string;
  interaction_partner: string | null;
  title: string;
  description: string;
};
export const coveragePlans = () => json<{ plans: CoveragePlan[] }>(`${RUN}/coverage_grid.json`).plans;

export const distinctness = () =>
  json<{ checked: boolean; distinct: boolean; matrix: Record<string, Record<string, boolean>> }>(
    "evidence/distinctness_matrix.json"
  );

/** "task_002_termui_custom_param" -> "task_002" */
export const shortId = (task: string) => task.split("_").slice(0, 2).join("_");

/** The config block `gates:` from config.yaml, as flat key/value pairs. */
export function gateConfig(): Record<string, number> {
  const out: Record<string, number> = {};
  const block = /^gates:\n((?:[ \t]+.*\n?)+)/m.exec(text("config.yaml"))?.[1] ?? "";
  for (const [, key, value] of block.matchAll(/^\s+(\w+):\s*([\d.]+)\s*$/gm)) out[key] = Number(value);
  return out;
}

export type RunMeta = { runId: string; repo: string; tag: string; commit: string; wallTimeS: number };
export function runMeta(): RunMeta {
  const s = summary();
  // "# Official Starter: pallets/click (tag 8.5.1, BSD-3-Clause)"
  const starter = /Official Starter:\s*(\S+)\s*\(tag ([^,)]+)/.exec(text("config.yaml"));
  return {
    runId: s.run_id,
    repo: starter?.[1] ?? "target repo",
    tag: starter?.[2] ?? "",
    commit: s.base_commit.slice(0, 7),
    wallTimeS: s.wall_time_s,
  };
}

/** The Tessera GitHub repo, from the clone command in its README. */
export function tesseraRepoUrl(): string {
  return /git clone (https:\/\/github\.com\/\S+?)(?:\.git)?\s/.exec(text("README.md"))?.[1] ?? "";
}

/* -------------------------------------------------------------- gates */

/** Gate keys in pipeline order. A rejected task stops partway; later gates never ran. */
export const GATE_ORDER = [
  "Precheck_patch",
  "Precheck_shape",
  "Precheck_hygiene",
  "Precheck_interface",
  "G1",
  "Precheck_base_ratio",
  "G5",
  "G2",
  "G3",
  "G4",
  "G6",
  "Harbor_official",
  "N1_upstream_novelty",
  "G7_solver",
] as const;
export type GateKey = (typeof GATE_ORDER)[number];

export const GATE_LABEL: Record<GateKey, string> = {
  Precheck_patch: "Patch precheck",
  Precheck_shape: "Shape precheck",
  Precheck_hygiene: "Test hygiene precheck",
  Precheck_interface: "Interface precheck",
  G1: "G1 Applies cleanly",
  Precheck_base_ratio: "Base fail ratio",
  G5: "G5 Every requirement tested",
  G2: "G2 Fail-to-pass",
  G3: "G3 No regressions",
  G4: "G4 Same result every time",
  G6: "G6 Mutation testing",
  Harbor_official: "Harbor official checks",
  N1_upstream_novelty: "N1 Not already in Click",
  G7_solver: "G7 Blind solve",
};

export type GateStatus = "passed" | "failed" | "not_run";
export type GateResult = { key: GateKey; label: string; status: GateStatus; record: unknown };

type GateRecord = { passed?: boolean | null; evidence?: unknown; [k: string]: unknown };

function gateResults(gates: Record<string, GateRecord>): GateResult[] {
  return GATE_ORDER.map((key, i) => {
    const record = gates[key];
    let status: GateStatus;
    if (!record) status = "not_run";
    else if (record.passed === true) status = "passed";
    else if (record.passed === false) status = "failed";
    // Some gates (Precheck_base_ratio) record numbers but no verdict: they passed if the task went on.
    else status = GATE_ORDER.slice(i + 1).some((k) => gates[k]) ? "passed" : "failed";
    return { key, label: GATE_LABEL[key], status, record: record ?? null };
  });
}

/* --------------------------------------------------------- candidates */

type ValidationReport = {
  task_id: string;
  gates: Record<string, GateRecord>;
  repairs: number | string;
  accepted: boolean;
  reject_reason: string | null;
  first_failing_gate: string | null;
  actual_module: string;
  actual_axis: string;
  actual_partner: string | null;
  actual_files_changed: string[];
  task_shape: string;
  run?: { run_id: string; task_tokens: number; task_estimated_cost_usd: number; wall_time_s: number };
};
type TaskMetadata = {
  title: string;
  acceptance_criteria: { id: string; text: string }[];
  interface: string[];
  test_map: Record<string, string[]>;
  behaviour_axis: string;
  interaction_partner: string | null;
};
type Rejected = { title: string; module: string; behaviour_axis: string; reason: string; first_failing_gate: string; repairs: string };

type Grading = {
  reward: number;
  fail_to_pass_passed: number;
  fail_to_pass_total: number;
  pass_to_pass_total: number;
  regression_failures_count: number;
};

export type Candidate = {
  id: string;
  short: string;
  title: string;
  module: string;
  axis: string;
  partner: string | null;
  filesChanged: string[];
  shape: string;
  repairs: number;
  status: "accepted" | "rejected";
  firstFailingGate: GateKey | null;
  reason: string | null;
  gates: GateResult[];
  mutants: { killed: number; total: number } | null;
  harbor: { nop: number | null; oracle: number | null } | null;
  g7: {
    reward: number;
    f2pPassed: number;
    f2pTotal: number;
    p2pTotal: number;
    regressions: number;
    attempts: number;
  } | null;
  /** This task's share of the run, from validation_report.json `run`. */
  run: { wallTimeS: number; tokens: number; costUsd: number } | null;
};

function report(task: string, accepted: boolean): ValidationReport {
  return json<ValidationReport>(
    accepted ? `evidence/${task}/validation_report.json` : `evidence/rejected/${task}/validation_report.json`
  );
}

function harborFromFiles(task: string) {
  const read = (agent: string) => {
    const rel = `evidence/harbor/${task}/${agent}/reward.txt`;
    return has(rel) ? Number(text(rel).trim()) : null;
  };
  return { nop: read("nop"), oracle: read("oracle") };
}

function buildCandidate(task: string, accepted: boolean): Candidate {
  const v = report(task, accepted);
  const g = v.gates;
  const meta = accepted ? json<TaskMetadata>(`evidence/${task}/task_metadata.json`) : null;
  const rej = accepted ? null : json<Rejected>(`evidence/rejected/${task}/rejected.json`);

  const g6 = (g.G6?.evidence as { outcomes?: { killed: boolean }[] } | undefined)?.outcomes;
  const harborGate = g.Harbor_official as { nop?: { reward: number | null }; oracle?: { reward: number | null } } | undefined;
  const g7ev = g.G7_solver?.evidence as { grading?: Grading; attempts_log?: unknown } | undefined;
  const grading = g7ev?.grading;

  return {
    id: task,
    short: shortId(task),
    title: meta?.title ?? rej?.title ?? task,
    module: v.actual_module || rej?.module || "",
    axis: v.actual_axis || rej?.behaviour_axis || "",
    partner: v.actual_partner ?? null,
    filesChanged: v.actual_files_changed ?? [],
    shape: v.task_shape ?? "",
    repairs: Number(v.repairs ?? 0),
    status: accepted ? "accepted" : "rejected",
    firstFailingGate: (v.first_failing_gate as GateKey) ?? null,
    reason: accepted ? null : summary().rejected_reasons[task] ?? rej?.reason ?? v.reject_reason,
    gates: gateResults(g),
    mutants: g6 ? { killed: g6.filter((o) => o.killed).length, total: g6.length } : null,
    harbor: accepted
      ? harborFromFiles(task)
      : harborGate
        ? { nop: harborGate.nop?.reward ?? null, oracle: harborGate.oracle?.reward ?? null }
        : null,
    g7: grading
      ? {
          reward: grading.reward,
          f2pPassed: grading.fail_to_pass_passed,
          f2pTotal: grading.fail_to_pass_total,
          p2pTotal: grading.pass_to_pass_total,
          regressions: grading.regression_failures_count,
          attempts: Array.isArray(g7ev?.attempts_log) ? g7ev.attempts_log.length : 0,
        }
      : null,
    run: v.run
      ? { wallTimeS: v.run.wall_time_s, tokens: v.run.task_tokens, costUsd: v.run.task_estimated_cost_usd }
      : null,
  };
}

export const candidates = once((): Candidate[] => {
  const s = summary();
  return [
    ...s.accepted_tasks.map((t) => buildCandidate(t, true)),
    ...s.rejected_tasks.map((t) => buildCandidate(t, false)),
  ].sort((a, b) => a.id.localeCompare(b.id));
});

const candidatesByShort = once(() => new Map(candidates().map((c) => [c.short, c])));
export const findCandidate = (short: string) => candidatesByShort().get(short);

/** How many candidates got through each stage, counted from their gates. */
export const funnel = once((): { key: string; label: string; value: number }[] => {
  const all = candidates();
  const stages: { key: string; label: string; gates: GateKey[] }[] = [
    { key: "pre", label: "Passed prechecks", gates: ["Precheck_patch", "Precheck_shape", "Precheck_hygiene", "Precheck_interface", "Precheck_base_ratio"] },
    { key: "g1g6", label: "Passed G1 to G6", gates: ["G1", "G5", "G2", "G3", "G4", "G6"] },
    { key: "harbor", label: "Passed Harbor", gates: ["Harbor_official"] },
    { key: "n1", label: "Passed N1", gates: ["N1_upstream_novelty"] },
    { key: "g7", label: "Passed G7", gates: ["G7_solver"] },
  ];
  const passed = (c: Candidate, keys: GateKey[]) =>
    keys.every((k) => c.gates.find((g) => g.key === k)?.status === "passed");
  const rows = [{ key: "all", label: "Candidates", value: all.length }];
  const reached: GateKey[] = [];
  for (const st of stages) {
    reached.push(...st.gates);
    rows.push({ key: st.key, label: st.label, value: all.filter((c) => passed(c, reached)).length });
  }
  return rows;
});

/* -------------------------------------------------------- task detail */

export type TestFile = { name: string; contents: string };
export type AcRow = { id: string; text: string; tests: string[] };
export type MutationOutcome = { id: string; desc: string; killed: boolean; rc?: number };

export type TaskDetail = {
  candidate: Candidate;
  instruction: { label: string; markdown: string } | null;
  patch: string | null;
  tests: TestFile[];
  acceptance: AcRow[];
  f2pCount: number | null;
  p2pCount: number | null;
  mutations: MutationOutcome[];
  harborRuns: { agent: "nop" | "oracle"; reward: number | null; summary: unknown }[];
};

/** Maps each requirement to the tests tagged with it (`# AC1` comments above a test). */
function acceptanceMap(criteria: { id: string; text: string }[], tests: TestFile[]): AcRow[] {
  const byAc = new Map<string, string[]>();
  for (const file of tests) {
    let pending: string[] = [];
    for (const line of file.contents.split("\n")) {
      const tag = /^\s*#\s*((?:AC\d+[\s,/&]*)+)\s*$/.exec(line);
      if (tag) pending = tag[1].match(/AC\d+/g) ?? [];
      const def = /^\s*(?:async\s+)?def\s+(test_\w+)/.exec(line);
      if (def && pending.length) {
        for (const ac of pending) byAc.set(ac, [...(byAc.get(ac) ?? []), def[1]]);
        pending = [];
      }
    }
  }
  return criteria.map((c) => ({ ...c, tests: byAc.get(c.id) ?? [] }));
}

export function taskDetail(short: string): TaskDetail | null {
  const c = findCandidate(short);
  if (!c) return null;
  const accepted = c.status === "accepted";
  const sample = `samples/${c.id}`;
  const rejectedDir = `evidence/rejected/${c.id}`;

  const instruction = accepted
    ? { label: "instruction.md", markdown: text(`${sample}/instruction.md`) }
    : has(`${rejectedDir}/requirements.md`)
      ? { label: "requirements.md", markdown: text(`${rejectedDir}/requirements.md`) }
      : null;
  const patchRel = accepted ? `${sample}/solution/reference.patch` : `${rejectedDir}/reference.patch`;

  const tests: TestFile[] = accepted
    ? files(`${sample}/tests/feature`).map((name) => ({
        name: `tests/feature/${name}`,
        contents: text(`${sample}/tests/feature/${name}`),
      }))
    : [];
  const meta = accepted ? json<TaskMetadata>(`evidence/${c.id}/task_metadata.json`) : null;

  const g6 = c.gates.find((g) => g.key === "G6")?.record as { evidence?: { outcomes?: (MutationOutcome & { rc?: number })[] } } | null;

  return {
    candidate: c,
    instruction,
    patch: has(patchRel) ? text(patchRel) : null,
    tests,
    acceptance: meta ? acceptanceMap(meta.acceptance_criteria, tests) : [],
    f2pCount: accepted ? json<string[]>(`${sample}/tests/fail_to_pass.json`).length : null,
    p2pCount: accepted ? json<string[]>(`${sample}/tests/pass_to_pass.json`).length : null,
    mutations: (g6?.evidence?.outcomes ?? []).map(({ id, desc, killed, rc }) => ({ id, desc, killed, rc })),
    harborRuns: accepted
      ? (["nop", "oracle"] as const).map((agent) => ({
          agent,
          reward: c.harbor?.[agent] ?? null,
          summary: json(`evidence/harbor/${c.id}/${agent}/grading_summary.json`),
        }))
      : [],
  };
}

/**
 * Shortens long arrays and strings so a gate's evidence can be sent to the
 * browser for the JSON viewer. The full record stays in the evidence files.
 */
export function trimForViewer(value: unknown, maxItems = 25, maxChars = 2000): unknown {
  if (Array.isArray(value)) {
    const head = value.slice(0, maxItems).map((v) => trimForViewer(v, maxItems, maxChars));
    return value.length > maxItems ? [...head, `… ${value.length - maxItems} more in the evidence file`] : head;
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, trimForViewer(v, maxItems, maxChars)]));
  }
  if (typeof value === "string" && value.length > maxChars) {
    return `${value.slice(0, maxChars)}… (${value.length - maxChars} more characters in the evidence file)`;
  }
  return value;
}

/* --------------------------------------------------------------- docs */

/** Rows of the first markdown table after a heading that starts with `heading`. */
export function markdownTable(rel: string, heading: string): string[][] {
  const lines = text(rel).split("\n");
  const start = lines.findIndex((l) => /^#+\s/.test(l) && l.replace(/^#+\s*/, "").startsWith(heading));
  if (start < 0) return [];
  const rows: string[][] = [];
  for (const line of lines.slice(start + 1)) {
    if (/^#+\s/.test(line)) break;
    if (!line.startsWith("|")) {
      if (rows.length) break;
      continue;
    }
    const cells = line.slice(1, line.trimEnd().length - 1).split(/(?<!\\)\|/).map((c) => c.trim());
    if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
    rows.push(cells);
  }
  return rows; // includes the header row
}

/** The checks table in docs/TECHNICAL_EXPLANATION.md (§5 "The checks"). */
export function checkDocs(): { name: string; proves: string; how: string }[] {
  return markdownTable("docs/TECHNICAL_EXPLANATION.md", "5. The checks")
    .slice(1)
    .map(([, name, proves, how]) => ({ name, proves, how }));
}

/** Model roles from docs/MODELS.md §1. */
export function modelRoles(): { role: string; does: string; model: string }[] {
  return markdownTable("docs/MODELS.md", "1. AI models in the pipeline")
    .slice(1)
    .map(([role, does, model]) => ({
      role: role.replace(/\*\*/g, ""),
      does,
      model: model.replace(/`/g, ""),
    }));
}

/** The one-command check: the first bash block under the README's "Try it" heading. */
export function oneCommand(): string {
  const md = text("README.md");
  const at = md.search(/^##.*Try it/m);
  return /```bash\n([\s\S]*?)```/.exec(md.slice(at))?.[1].trimEnd() ?? "";
}

/** The MANUAL_STEPS.md row for the Batch 3 run, if there is one. */
export function batch3ManualStep(): string | null {
  const runId = summary().run_id;
  const row = text("MANUAL_STEPS.md")
    .split("\n")
    .find((l) => l.startsWith("|") && l.includes(runId));
  return row ?? null;
}

/** What the two honesty documents hold: dated rows in MANUAL_STEPS.md and the numbered known limitations. */
export const honestyNotes = once(() => {
  const known = text("docs/LIMITATIONS.md").split(/^## /m).find((s) => s.startsWith("Known limitations")) ?? "";
  return {
    manualEntries: text("MANUAL_STEPS.md").split("\n").filter((l) => /^\|\s*\d{4}-\d{2}-\d{2}\s*\|/.test(l)).length,
    limitations: [...known.matchAll(/^\d+\.\s+\*\*(.+?)\*\*/gm)].map((m) => m[1].replace(/\.$/, "")),
  };
});

/* ------------------------------------------------- clean container runs */

export type VerifyRun = {
  file: string;
  at: string;
  timeLogged: boolean;
  commit: string | null;
  testsPassed: number | null;
  nopPassed: number;
  oraclePassed: number;
  durationS: number | null;
  exitCode: number | null;
};

export const verifyRuns = once((): VerifyRun[] => {
  const dir = "evidence/clean_container";
  return files(dir)
    .filter((f) => f.endsWith(".log"))
    .map((file) => {
      const log = text(`${dir}/${file}`);
      const fileDate = /(\d{4}-\d{2}-\d{2})/.exec(file)?.[1] ?? "";
      const headerDate = /date:\s*(\S+Z)/.exec(log)?.[1];
      const summaryStamp = /Summary \((\d{4}-\d{2}-\d{2})__(\d{2})-(\d{2})-(\d{2})\)/.exec(log);
      const at =
        headerDate ??
        (summaryStamp ? `${summaryStamp[1]}T${summaryStamp[2]}:${summaryStamp[3]}:${summaryStamp[4]}Z` : `${fileDate}T00:00:00Z`);
      const done = [...log.matchAll(/=== \[(\d+)s\] done/g)].pop();
      const exit = /EXIT=(\d+)/.exec(log);
      return {
        file,
        at,
        timeLogged: Boolean(headerDate || summaryStamp),
        commit:
          /commit:\s*([0-9a-f]{7,})/.exec(log)?.[1] ??
          /@ ([0-9a-f]{7,})/.exec(log)?.[1] ??
          /_([0-9a-f]{7})\.log$/.exec(file)?.[1] ??
          null,
        testsPassed: Number(/(\d+) passed in/.exec(log)?.[1] ?? NaN) || null,
        nopPassed: (log.match(/Nop check passed/g) ?? []).length,
        oraclePassed: (log.match(/Oracle check passed/g) ?? []).length,
        durationS: done ? Number(done[1]) : null,
        exitCode: exit ? Number(exit[1]) : null,
      };
    })
    .sort((a, b) => a.at.localeCompare(b.at));
});

/** The terminal page's clean-container log (TERMINAL_RUN), split at its "=== [Ns] title" lines. */
export const replayRun = once((): ReplayRun => {
  const file = TERMINAL_RUN;
  const trim = (lines: string[]) => {
    let a = 0;
    let b = lines.length;
    while (a < b && !lines[a].trim()) a++;
    while (b > a && !lines[b - 1].trim()) b--;
    return lines.slice(a, b);
  };
  const preamble: string[] = [];
  const raw: { title: string; startS: number; output: string[] }[] = [];
  for (const line of text(`evidence/clean_container/${file}`).split("\n")) {
    const head = /^=== \[(\d+)s\] (.+)$/.exec(line);
    if (head) raw.push({ title: head[2].trim(), startS: Number(head[1]), output: [] });
    else if (!/^EXIT=\d+$/.test(line)) (raw.at(-1)?.output ?? preamble).push(line);
  }
  const end = raw.find((s) => s.title === "done");
  const steps = raw.filter((s) => s.title !== "done");
  const m = verifyRuns().find((r) => r.file === file);
  return {
    file,
    at: m?.at ?? "",
    timeLogged: m?.timeLogged ?? false,
    commit: m?.commit ?? null,
    preamble: trim(preamble),
    steps: steps.map((s, i) => {
      const next = steps[i + 1]?.startS ?? end?.startS;
      return {
        title: s.title,
        startS: s.startS,
        durationS: next == null ? null : next - s.startS,
        output: trim(s.output),
      };
    }),
    totalS: end?.startS ?? null,
    exitCode: m?.exitCode ?? null,
  };
});

/* ------------------------------------------------------ evidence tree */

export type EvidenceNode = { name: string; path: string; children?: EvidenceNode[] };
export const evidenceTree = () => json<{ commit: string; tree: EvidenceNode[] }>("evidence-tree.json");

/* ---------------------------------------------------------- mutations */

export type Mutant = {
  id: string;
  /** Operator from the id: "M12_return_val_none" -> "return_val_none". */
  operator: string;
  file: string;
  before: string;
  after: string;
  killed: boolean;
  rc: number | null;
  /** The raw desc, kept for anything that does not parse as "file: before -> after". */
  desc: string;
};

/** "src/click/core.py: if x is None: -> if x is not None:" -> parts. */
export function parseMutant(o: { id: string; desc: string; killed: boolean; rc?: number }): Mutant {
  const m = /^([^:\s]+\.\w+): ([\s\S]*?) -> ([\s\S]*)$/.exec(o.desc);
  return {
    id: o.id,
    operator: o.id.replace(/^M\d+_/, ""),
    file: m?.[1] ?? "",
    before: m?.[2] ?? o.desc,
    after: m?.[3] ?? "",
    killed: o.killed,
    rc: typeof o.rc === "number" ? o.rc : null,
    desc: o.desc,
  };
}

export type MutationRow = { short: string; id: string; title: string; threshold: number | null; mutants: Mutant[] };

/** One row per accepted task, from gates.G6.evidence in its validation_report.json. */
export const mutationRows = once((): MutationRow[] => {
  return candidates()
    .filter((c) => c.status === "accepted")
    .map((c) => {
      const ev = (c.gates.find((g) => g.key === "G6")?.record as {
        evidence?: { outcomes?: { id: string; desc: string; killed: boolean; rc?: number }[]; threshold?: number };
      } | null)?.evidence;
      return {
        short: c.short,
        id: c.id,
        title: c.title,
        threshold: ev?.threshold ?? null,
        mutants: (ev?.outcomes ?? []).map(parseMutant),
      };
    });
});

/* ----------------------------------------------------- task packages */

/** Every file of an accepted task's Harbor package (samples/<task>/), as relative paths. */
export function packageFiles(task: string): string[] {
  const walk = (rel: string): string[] =>
    files(rel).flatMap((name) => {
      const path = `${rel}/${name}`;
      return statSync(join(ROOT, path)).isDirectory() ? walk(path) : [path];
    });
  const base = `samples/${task}`;
  return walk(base).map((p) => p.slice(base.length + 1));
}
