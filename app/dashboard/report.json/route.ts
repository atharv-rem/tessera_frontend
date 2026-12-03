/**
 * /dashboard/report.json: the run summary plus one entry per candidate, built
 * at build time from run_summary.json, ledger.json and each task's
 * validation_report.json. Prerendered: it reads no request data.
 */
import { claims } from "../_lib/claims";
import { candidates, ledger, runMeta, summary } from "../_lib/tessera";

export function GET() {
  const s = summary();
  const l = ledger();
  const meta = runMeta();
  const all = candidates();
  const accepted = all.filter((c) => c.status === "accepted");
  const audit = claims();

  const report = {
    $comment:
      "Built by the Tessera site from the run's evidence files: evidence/runs/batch3/run_summary.json, ledger.json and evidence/**/validation_report.json.",
    run: {
      run_id: s.run_id,
      target: `${meta.repo} ${meta.tag}`,
      base_commit: s.base_commit,
      candidates: all.length,
      accepted: accepted.length,
      rejected: all.length - accepted.length,
      wall_time_s: s.wall_time_s,
      model_calls: l.total_calls,
      cache_hits: l.cache_hits,
      input_tokens: l.total_input_tokens,
      output_tokens: l.total_output_tokens,
      estimated_cost_usd: l.total_cost_usd,
      mutants_caught: accepted.reduce((n, c) => n + (c.mutants?.killed ?? 0), 0),
      mutants_total: accepted.reduce((n, c) => n + (c.mutants?.total ?? 0), 0),
    },
    tasks: all.map((c) => ({
      task_id: c.id,
      title: c.title,
      accepted: c.status === "accepted",
      first_failing_check: c.firstFailingGate,
      reject_reason: c.reason,
      repairs: c.repairs,
      module: c.module,
      behaviour_axis: c.axis,
      task_shape: c.shape,
      files_changed: c.filesChanged,
      checks: Object.fromEntries(c.gates.map((g) => [g.key, g.status])),
      mutants: c.mutants,
      harbor: c.harbor,
      blind_solve: c.g7
        ? {
            reward: c.g7.reward,
            fail_to_pass_passed: c.g7.f2pPassed,
            fail_to_pass_total: c.g7.f2pTotal,
            pass_to_pass_total: c.g7.p2pTotal,
            regression_failures: c.g7.regressions,
            attempts: c.g7.attempts,
          }
        : null,
      wall_time_s: c.run?.wallTimeS ?? null,
      tokens: c.run?.tokens ?? null,
      estimated_cost_usd: c.run?.costUsd ?? null,
    })),
    claims_audit: {
      all_match: audit.every((c) => c.ok),
      claims: audit.map((c) => ({ id: c.id, claim: c.claim, stated: c.stated, recomputed: c.recomputed, matches: c.ok })),
    },
  };

  return new Response(JSON.stringify(report, null, 2) + "\n", {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="tessera-report.json"',
    },
  });
}
