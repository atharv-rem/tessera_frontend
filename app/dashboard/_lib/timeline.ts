/** Data for the Run timeline page, from the validation reports, ledger.json and run.log. */
import { logLines } from "./run-log";
import { GATE_LABEL, candidates, ledger, summary } from "./tessera";

const close = (a: number, b: number) => Math.abs(a - b) < 1e-6;

export function timeline() {
  const s = summary();
  const l = ledger();

  // Run order: the order of the "── Candidate k/12" lines in run.log.
  const order = logLines()
    .filter((x) => x.opensTask)
    .map((x) => x.task!);
  const tasks = candidates()
    .map((c) => ({
      short: c.short,
      title: c.title,
      status: c.status,
      outcomeText: c.status === "accepted" ? "Accepted" : `Rejected at ${c.firstFailingGate ? GATE_LABEL[c.firstFailingGate] : "?"}`,
      stoppedAt: c.firstFailingGate ? GATE_LABEL[c.firstFailingGate] : "None",
      order: order.indexOf(c.id) + 1,
      wallTimeS: c.run?.wallTimeS ?? 0,
      tokens: c.run?.tokens ?? 0,
      costUsd: c.run?.costUsd ?? 0,
      repairs: c.repairs,
    }))
    .sort((a, b) => a.order - b.order);
  if (tasks.some((t) => t.order === 0)) throw new Error("Run timeline: a candidate has no section in run.log");

  const calls = l.entries.map((e, i) => ({
    order: i + 1,
    model: e.model,
    durationS: e.duration_s,
    inputTokens: e.input_tokens,
    outputTokens: e.output_tokens,
    costUsd: e.cost_usd,
    cacheHit: e.cache_hit,
    promptHash: e.prompt_hash ?? "",
  }));
  const sum = (k: "inputTokens" | "outputTokens" | "costUsd" | "durationS") => calls.reduce((n, c) => n + c[k], 0);
  const inputTokens = sum("inputTokens");
  const outputTokens = sum("outputTokens");
  const costUsd = sum("costUsd");
  const cacheHits = calls.filter((c) => c.cacheHit).length;

  const totalsMatch =
    calls.length === l.total_calls &&
    calls.length === s.total_calls &&
    cacheHits === l.cache_hits &&
    cacheHits === s.cache_hits &&
    inputTokens === l.total_input_tokens &&
    inputTokens === s.total_input_tokens &&
    outputTokens === l.total_output_tokens &&
    outputTokens === s.total_output_tokens &&
    close(costUsd, l.total_cost_usd) &&
    close(costUsd, s.estimated_cost_usd);

  return {
    wallTimeS: s.wall_time_s,
    taskTimeS: tasks.reduce((n, t) => n + t.wallTimeS, 0),
    tasks,
    calls,
    models: [...new Set(calls.map((c) => c.model))],
    cacheHits,
    inputTokens,
    outputTokens,
    tokens: inputTokens + outputTokens,
    costUsd,
    callTimeS: sum("durationS"),
    totalsMatch,
  };
}
