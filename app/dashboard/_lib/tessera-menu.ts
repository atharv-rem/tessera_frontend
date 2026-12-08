/**
 * Data for the Terminal page's copy of the Tessera menu, read at build time from the same
 * committed files the real menu (factory/ui.py) and `tessera report` (factory/cli.py) read.
 * The formatting helpers follow the Python they mirror; keep them in step.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import type { GateRow, MenuData, MenuFile, MenuRejected, MenuSample, RecordedOutput, ReportRunRow, ReportTaskRow } from "./menu-types";
import { once, replayRun } from "./tessera";

const ROOT = join(process.cwd(), "data", "tessera");
const read = (rel: string) => readFileSync(join(ROOT, rel), "utf8").replace(/\r\n/g, "\n");
const has = (rel: string) => existsSync(join(ROOT, rel));
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Json = any;
const json = (rel: string): Json => JSON.parse(read(rel));

/** Python's len(text.splitlines()), for text with \n line ends. */
const lineCount = (text: string) => (text ? text.replace(/\n$/, "").split("\n").length : 0);
const file = (rel: string): MenuFile => {
  const text = read(rel);
  return { path: rel, text, lines: lineCount(text) };
};

/** Python's str() of a JSON number: floats keep their ".0". Rewards and rates are floats. */
const pyFloat = (v: unknown) => (typeof v === "number" ? (Number.isInteger(v) ? v.toFixed(1) : String(v)) : String(v));

/* ------------------------------------------------- ui.py: gate checklist */

const GATE_LABELS: Record<string, string> = {
  G1: "G1 apply",
  G5: "G5 traceability",
  G2: "G2 fail→pass",
  G3: "G3 regressions",
  G4: "G4 determinism",
  G6: "G6 mutation",
  Harbor_official: "Harbor",
  N1_upstream_novelty: "N1 novelty",
  G7_solver: "G7 blind solver",
  G7_audit: "G7 audit",
  G7_solver_post_audit: "G7 after audit",
};
const DETAIL_MAX = 60;

function short(value: unknown) {
  const text = String(value ?? "").split(/\s+/).filter(Boolean).join(" ");
  return text.length <= DETAIL_MAX ? text : text.slice(0, DETAIL_MAX - 1) + "…";
}

function gateDetail(name: string, gate: Json): string {
  if (name === "G6") return `${gate.killed ?? 0}/${gate.mutants ?? 0} mutants caught`;
  if (name === "Harbor_official") return `nop ${pyFloat(gate.nop?.reward ?? "-")} · oracle ${pyFloat(gate.oracle?.reward ?? "-")}`;
  if (name.startsWith("G7_solver")) return short(gate.notes);
  if (name === "G7_audit") return short(gate.verdict);
  return typeof gate.evidence === "string" ? short(gate.evidence) : "";
}

function gateRows(gates: Record<string, Json>): GateRow[] {
  const prechecks = Object.entries(gates).filter(([k]) => k.startsWith("Precheck_"));
  const rows: GateRow[] = [];
  if (prechecks.length)
    rows.push({ label: "Prechecks", passed: prechecks.every(([, g]) => g?.passed !== false), detail: `${prechecks.length} early checks` });
  for (const [name, gate] of Object.entries(gates))
    if (GATE_LABELS[name] && gate && typeof gate === "object" && !Array.isArray(gate))
      rows.push({ label: GATE_LABELS[name], passed: typeof gate.passed === "boolean" ? gate.passed : null, detail: gateDetail(name, gate) });
  return rows;
}

/* --------------------------------------------- ui.py: samples, rejected */

/** Python sorts Path objects part by part. */
const byParts = (a: string, b: string) => {
  const pa = a.split("/");
  const pb = b.split("/");
  for (let i = 0; i < Math.min(pa.length, pb.length); i++) if (pa[i] !== pb[i]) return pa[i] < pb[i] ? -1 : 1;
  return pa.length - pb.length;
};

function walkFiles(rel: string): string[] {
  return readdirSync(join(ROOT, rel)).flatMap((name) => {
    const path = `${rel}/${name}`;
    return statSync(join(ROOT, path)).isDirectory() ? walkFiles(path) : [path];
  });
}

function samples(samplesDir: string): MenuSample[] {
  if (!has(samplesDir)) return [];
  return readdirSync(join(ROOT, samplesDir))
    .filter((d) => !d.startsWith("_") && has(`${samplesDir}/${d}/task.toml`))
    .sort()
    .map((name): MenuSample => {
      const dir = `${samplesDir}/${name}`;
      const reportPath = `evidence/${name}/validation_report.json`;
      const report = has(reportPath) ? json(reportPath) : null;
      const accepted = report ? Boolean(report.accepted) : null;
      const files = walkFiles(dir)
        .map((p) => relative(join(ROOT, dir), join(ROOT, p)).split(sep).join("/"))
        .sort(byParts);
      const featureDir = `${dir}/tests/feature`;
      return {
        name,
        dir,
        accepted,
        status: report == null ? "no report" : accepted ? "accepted" : "rejected",
        difficulty: report?.difficulty_label ?? "",
        gates: gateRows(report?.gates ?? {}),
        postAuditNote: has(`evidence/${name}/POST_AUDIT_NOTE.md`) ? `evidence/${name}/POST_AUDIT_NOTE.md` : null,
        instruction: file(`${dir}/instruction.md`),
        testLists: [
          ["fail_to_pass.json", "new feature tests: fail before the change, pass after it"],
          ["pass_to_pass.json", "existing Click tests that must keep passing"],
        ].map(([f, meaning]) => {
          const path = `${dir}/tests/${f}`;
          return { path, count: has(path) ? (json(path) as unknown[]).length : null, meaning };
        }),
        feature: has(featureDir)
          ? readdirSync(join(ROOT, featureDir))
              .filter((f) => f.endsWith(".py"))
              .sort()
              .map((f) => file(`${featureDir}/${f}`))
          : [],
        // Sizes of the files as committed (\n line ends), whatever this checkout uses.
        files: files.map((p) => ({ path: p, size: Buffer.byteLength(read(`${dir}/${p}`)) })),
        toml: has(`${dir}/task.toml`) ? file(`${dir}/task.toml`) : null,
        patch: has(`${dir}/solution/reference.patch`) ? read(`${dir}/solution/reference.patch`) : "",
      };
    });
}

function rejected(): MenuRejected[] {
  const root = "evidence/rejected";
  if (!has(root)) return [];
  return readdirSync(join(ROOT, root))
    .sort()
    .filter((d) => has(`${root}/${d}/rejected.json`))
    .map((name): MenuRejected => {
      const dir = `${root}/${name}`;
      const info = json(`${dir}/rejected.json`);
      return {
        name,
        dir,
        accepted: false,
        status: "rejected",
        difficulty: "",
        gates: gateRows(info.gates ?? {}),
        postAuditNote: has(`${dir}/POST_AUDIT_NOTE.md`) ? `${dir}/POST_AUDIT_NOTE.md` : null,
        title: String(info.title ?? ""),
        reason: String(info.reason ?? "").split(/\s+/).filter(Boolean).join(" "),
        firstFailingGate: String(info.first_failing_gate ?? "-"),
        requirements: has(`${dir}/requirements.md`) ? file(`${dir}/requirements.md`) : null,
        patch: has(`${dir}/reference.patch`) ? read(`${dir}/reference.patch`) : null,
      };
    });
}

/* ------------------------------------------------ cli.py: tessera report */

/** Each run folder's run_summary.json, then each run/run_summary.json one level down, sorted, as `tessera report` globs them. */
function summaryFiles(): string[] {
  const root = "evidence/runs";
  if (!has(root)) return [];
  const dirs = readdirSync(join(ROOT, root)).sort();
  return [
    ...dirs.map((d) => `${root}/${d}/run_summary.json`).filter(has),
    ...dirs.map((d) => `${root}/${d}/run/run_summary.json`).filter(has),
  ];
}

function report(): MenuData["report"] {
  const files = summaryFiles();
  const runs = files.map((f): ReportRunRow => {
    const d = json(f);
    return {
      src: "evid",
      runId: String(d.run_id ?? f.split("/").at(-2)),
      accRej: `${d.accepted ?? 0}/${d.n_targeted ?? 0} (r${d.rejected ?? 0})`,
      dist: d.distinctness?.distinct ? "5x5 ✓" : "-",
      tokens: Math.trunc(Number(d.total_tokens ?? 0)).toLocaleString("en-US"),
      cost: d.replay ? "replayed" : `$${Number(d.estimated_cost_usd ?? 0).toFixed(4)}`,
      time: `${Number(d.wall_time_s ?? 0).toFixed(0)}s`,
    };
  });
  const tasks = readdirSync(join(ROOT, "evidence"))
    .filter((d) => d.startsWith("task_") && has(`evidence/${d}/validation_report.json`))
    .sort()
    .map((d): ReportTaskRow => {
      const r = json(`evidence/${d}/validation_report.json`);
      const g6 = r.gates?.G6 ?? {};
      const harbor = r.gates?.Harbor_official ?? {};
      const g7 = r.gates?.G7_solver ?? {};
      return {
        task: r.task_id,
        shape: String(r.task_shape ?? "-"),
        mutants: `${g6.killed ?? 0}/${g6.mutants ?? 0} (${Math.round(Number(g6.kill_rate ?? 0) * 100)}%)`,
        nopOracle: `${pyFloat(harbor.nop?.reward ?? "-")} / ${pyFloat(harbor.oracle?.reward ?? "-")}`,
        solver: r.difficulty_label || (g7.solved ? "1.0 (solved)" : String(g7.notes ?? "-")),
      };
    });
  return { files: files.length, runs, tasks };
}

/** ui.py's latest_run_summary: the newest non-replay run in evidence/runs. */
function latest(): MenuData["latest"] {
  const all = summaryFiles().map((f) => json(f)).filter((s) => !s.replay && s.run_id);
  if (!all.length) return null;
  const s = all.reduce((a, b) => (String(b.run_id) > String(a.run_id) ? b : a));
  return { accepted: s.accepted ?? 0, targeted: s.n_targeted ?? 0, rejected: s.rejected ?? 0 };
}

function recorded(prefix: string): RecordedOutput | null {
  const step = replayRun().steps.find((s) => s.title.startsWith(prefix));
  return step ? { lines: step.output, durationS: step.durationS, logStep: step.title } : null;
}

export const menuData = once((): MenuData => {
  const samplesDir = /^\s*samples_dir:\s*"?([^"\n]+?)"?\s*$/m.exec(read("config.yaml"))?.[1] ?? "samples";
  return {
    version: /^version\s*=\s*"([^"]+)"/m.exec(read("pyproject.toml"))?.[1] ?? "",
    samplesDir,
    latest: latest(),
    samples: samples(samplesDir),
    rejected: rejected(),
    report: report(),
    recorded: {
      doctor: recorded("tessera doctor"),
      pytest: recorded("pytest"),
      verify: recorded("tessera verify"),
      replay: recorded("tessera run --replay"),
    },
  };
});
