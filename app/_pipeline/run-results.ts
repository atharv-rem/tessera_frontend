import { plainReason } from "@/app/dashboard/_lib/reasons";
import { candidates, type GateKey } from "@/app/dashboard/_lib/tessera";
import type { StepId } from "./steps";

/** A rejected task and the step that stopped it. */
export type Stop = { task: string; note: string; href: string };

export type RunResults = {
  accepted: number;
  rejected: number;
  stops: Partial<Record<StepId, Stop[]>>;
};

/** The pipeline step a gate belongs to. */
function stepFor(gate: GateKey): StepId {
  if (gate.startsWith("Precheck")) return "pre";
  if (gate === "Harbor_official") return "harbor";
  if (gate === "N1_upstream_novelty") return "n1";
  if (gate === "G7_solver") return "g7";
  return gate.toLowerCase() as StepId;
}

/** Batch 3 results, read at build time from the validation reports. */
export function getRunResults(): RunResults {
  const all = candidates();
  const stops: RunResults["stops"] = {};
  for (const c of all.filter((c) => c.status === "rejected")) {
    if (!c.firstFailingGate) throw new Error(`${c.id}: rejected with no first failing gate`);
    (stops[stepFor(c.firstFailingGate)] ??= []).push({
      task: c.short,
      note: plainReason(c)?.text ?? c.reason ?? "",
      href: `/dashboard/tasks/${c.short}`,
    });
  }
  const accepted = all.filter((c) => c.status === "accepted").length;
  return { accepted, rejected: all.length - accepted, stops };
}
