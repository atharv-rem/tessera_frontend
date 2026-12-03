import stated from "@/data/claims.json";
import { logTaskSummary, repairsFor } from "./run-log";
import {
  batch3ManualStep,
  candidates,
  distinctness,
  ledger,
  once,
  summary,
  verifyRuns,
} from "./tessera";

type Value = number | string | boolean;

export type Claim = {
  id: string;
  claim: string;
  stated: Value;
  recomputed: Value | null;
  /** Where the recomputed value comes from. */
  from: string;
  source: string;
  ok: boolean;
};

const ratio = (n: number, d: number) => `${n} / ${d}`;

/** Each headline claim, worked out again from the evidence files. */
function recompute(): Record<string, { value: Value | null; from: string }> {
  const all = candidates();
  const accepted = all.filter((c) => c.status === "accepted");
  const s = summary();
  const l = ledger();
  const killed = accepted.reduce((n, c) => n + (c.mutants?.killed ?? 0), 0);
  const mutants = accepted.reduce((n, c) => n + (c.mutants?.total ?? 0), 0);
  const matrix = distinctness().matrix;
  const overlaps = Object.entries(matrix).flatMap(([a, row]) =>
    Object.entries(row).filter(([b, same]) => a !== b && same)
  ).length;
  const latest = verifyRuns().at(-1);
  const manual = batch3ManualStep();

  return {
    candidates: { value: all.length, from: "validation_report.json files (accepted + rejected)" },
    accepted: { value: accepted.length, from: "validation reports with accepted = true" },
    rejected: { value: all.length - accepted.length, from: "evidence/rejected/*/validation_report.json" },
    mutants: { value: ratio(killed, mutants), from: "sum of killed in gates.G6.evidence.outcomes" },
    mutation_rate: {
      value: mutants ? `${((killed / mutants) * 100).toFixed(1)}%` : null,
      from: "killed / total mutants",
    },
    nop: {
      value: ratio(accepted.filter((c) => c.harbor?.nop === 0).length, accepted.length),
      from: "evidence/harbor/*/nop/reward.txt",
    },
    oracle: {
      value: ratio(accepted.filter((c) => c.harbor?.oracle === 1).length, accepted.length),
      from: "evidence/harbor/*/oracle/reward.txt",
    },
    regressions: {
      value: (() => {
        // Every accepted task must keep all existing tests passing.
        const p2p = accepted.map((c) => c.g7?.p2pTotal ?? 0);
        const regressed = accepted.some((c) => (c.g7?.regressions ?? 1) > 0);
        const total = Math.max(...p2p);
        return regressed || Math.min(...p2p) !== total ? "regressions found" : ratio(total, total);
      })(),
      from: "G7 grading: pass_to_pass_total and regression_failures_count",
    },
    novel: {
      value: ratio(
        accepted.filter((c) => c.gates.find((g) => g.key === "N1_upstream_novelty")?.status === "passed").length,
        accepted.length
      ),
      from: "gates.N1_upstream_novelty.passed",
    },
    distinct: {
      value: distinctness().distinct && overlaps === 0,
      from: `distinctness_matrix.json (${overlaps} off-diagonal overlaps)`,
    },
    g7: {
      value: ratio(accepted.filter((c) => c.g7?.reward === 1 && c.g7.attempts === 1).length, accepted.length),
      from: "G7 grading reward = 1.0 with one entry in attempts_log",
    },
    pipeline_tests: {
      value: latest?.testsPassed ?? null,
      from: latest ? `evidence/clean_container/${latest.file}` : "no clean-container log",
    },
    manual_edits: {
      value: manual && /No file inside any Batch 3 package was edited/.test(manual) ? 0 : null,
      from: "MANUAL_STEPS.md entry for this run",
    },
    cost: { value: Number(l.total_cost_usd.toFixed(4)), from: "ledger.json total_cost_usd" },
    tokens: { value: l.total_input_tokens + l.total_output_tokens, from: "ledger.json input + output tokens" },
    wall_time: { value: Math.round(s.wall_time_s), from: "run_summary.json wall_time_s" },
    harbor_both: {
      value: ratio(accepted.filter((c) => c.harbor?.nop === 0 && c.harbor?.oracle === 1).length, accepted.length),
      from: "evidence/harbor/*/{nop,oracle}/reward.txt, both on the same task",
    },
    repaired: (() => {
      // run.log's own summary, cross-checked against the repair lines in each
      // task's section and the repairs field of each validation report.
      const fromLog = logTaskSummary().filter((t) => t.accepted);
      const consistent = fromLog.every(
        (t) =>
          repairsFor(t.task).length === t.repairs &&
          accepted.find((c) => c.id === t.task)?.repairs === t.repairs
      );
      return {
        value:
          consistent && fromLog.length === accepted.length
            ? ratio(fromLog.filter((t) => t.repairs > 0).length, fromLog.length)
            : null,
        from: "run.log \"Detailed Gate / Mutant Operators Summary\" repairs=N, matched to its repair lines and validation reports",
      };
    })(),
    llm_calls: {
      value: l.entries.length === l.total_calls && l.total_calls === s.total_calls ? l.entries.length : null,
      from: "ledger.json entries, equal to total_calls in ledger.json and run_summary.json",
    },
  };
}

export const claims = once((): Claim[] => {
  const found = recompute();
  return stated.claims.map((c) => {
    const r = found[c.id] ?? { value: null, from: "no check for this claim" };
    return { ...c, recomputed: r.value, from: r.from, ok: r.value !== null && r.value === c.stated };
  });
});

export const allClaimsMatch = () => claims().every((c) => c.ok);
