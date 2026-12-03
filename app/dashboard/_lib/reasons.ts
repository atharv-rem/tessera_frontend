/**
 * Plain-English versions of each rejection reason, built from the record of
 * the gate that stopped the task. Every detail (file names, requirement ids,
 * repair counts, the solver's error) is read from the evidence; only the
 * wording around it is ours. A gate with no wording here falls back to the
 * reason exactly as the pipeline logged it.
 */
import { GATE_LABEL, candidates, type Candidate } from "./tessera";

type Record = { [k: string]: unknown };
const rec = (c: Candidate, key: string) => (c.gates.find((g) => g.key === key)?.record ?? null) as Record | null;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const quote = (s: string) => `“${s}”`;

export type PlainReason = {
  /** Short label for the check that stopped it: "G5 Every requirement tested". */
  gate: string;
  /** One or two plain sentences, true to the logged reason. */
  text: string;
  /** The reason exactly as the pipeline logged it. */
  raw: string;
};

export function plainReason(c: Candidate): PlainReason | null {
  if (c.status !== "rejected" || !c.firstFailingGate) return null;
  const raw = c.reason ?? "";
  const gate = GATE_LABEL[c.firstFailingGate] ?? c.firstFailingGate;
  const r = rec(c, c.firstFailingGate);
  let text: string | null = null;

  switch (c.firstFailingGate) {
    case "Precheck_shape": {
      const files = (r?.actual_files_changed as string[] | undefined) ?? c.filesChanged;
      const shape = (r?.task_shape as string | undefined) ?? c.shape;
      if (files.length && shape) {
        const rule = ((r?.violations as string[] | undefined) ?? []).find((v) => v.startsWith("task must"));
        // Say so, from the data, when an accepted task carries the same shape label.
        const same = candidates()
          .filter((o) => o.status === "accepted" && o.shape === shape)
          .map((o) => o.short);
        text =
          `Too narrow: the solution changed only ${plural(files.length, "file")} (${files.join(", ")}) and the shape check labelled it ${quote(shape)}, a disallowed shape.` +
          (rule ? ` The check’s rule: ${quote(rule.replace(">=", "at least "))}.` : "") +
          (same.length ? ` This was not applied evenly: ${same.join(", ")} has the same label and passed this check.` : "");
      }
      break;
    }
    case "G5": {
      const uncovered = (r?.uncovered_criteria as string[] | undefined) ?? [];
      if (uncovered.length)
        text = `Requirement ${uncovered.join(", ")} still had no test after ${plural(c.repairs, "repair")}, so the instructions and the tests did not match.`;
      break;
    }
    case "Harbor_official": {
      const nop = r?.nop as { reward?: number | null; returncode?: number } | undefined;
      if (nop && nop.reward == null)
        text = `The official Harbor nop run (an agent that does nothing) returned no score${typeof nop.returncode === "number" ? ` and exited with code ${nop.returncode}` : ""}, where it must score 0.0. A package that cannot grade an empty attempt is not accepted.`;
      break;
    }
    case "G7_solver": {
      const ev = (r?.evidence ?? {}) as { inconclusive?: boolean; grading?: { error?: string } };
      const error = ev.grading?.error ?? "";
      const notVerbatim = /FIND block not matched verbatim/.test(error);
      if (ev.inconclusive || r?.inconclusive)
        text = `Rejected: solver tooling failed, so we did not accept the task. ${
          notVerbatim
            ? `The blind solver's edit did not match the source text exactly (${quote("FIND block not matched verbatim")}), so it produced an empty patch`
            : "The blind solver produced an empty patch"
        }, even after a retry. The result is inconclusive: it does not show the task is unsolvable.`;
      break;
    }
  }
  return { gate, text: text ?? raw, raw };
}
