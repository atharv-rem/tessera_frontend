import summary from "@/data/batch3/run_summary.json";
import type { StepId } from "./steps";

/** A rejected task and the step that stopped it. */
export type Stop = { task: string; note: string };

export type RunResults = {
  accepted: number;
  rejected: number;
  stops: Partial<Record<StepId, Stop[]>>;
};

/* Plain-English notes for the rejected tasks; the raw reason is the fallback. */
const NOTES: Record<string, string> = {
  task_005: "Too simple: it only added one argument check.",
  task_004: "One requirement still had no test after 2 repairs.",
  task_006: "The nop run returned no score.",
  task_008: "The solver produced no usable patch, even after a retry.",
};

/** Works out which step stopped a task from the reason the pipeline logged. */
function stepFor(reason: string): StepId {
  if (reason.startsWith("Task shape") || reason.startsWith("Pre-check")) return "pre";
  if (reason.startsWith("Official Harbor")) return "harbor";
  const gate = /^(G[1-7]|N1)\b/.exec(reason);
  if (gate) return gate[1].toLowerCase() as StepId;
  throw new Error(`run_summary.json: no pipeline step matches the reason "${reason}"`);
}

const shortId = (task: string) => task.split("_").slice(0, 2).join("_");

/** Batch 3 results, read at build time from data/batch3/run_summary.json. */
export function getRunResults(): RunResults {
  const stops: RunResults["stops"] = {};
  for (const [task, reason] of Object.entries(summary.rejected_reasons)) {
    const id = shortId(task);
    (stops[stepFor(reason)] ??= []).push({ task: id, note: NOTES[id] ?? reason });
  }
  return { accepted: summary.accepted, rejected: summary.rejected, stops };
}
