/**
 * Plain-English versions of each rejection reason, built from the record of
 * the gate that stopped the task. Every detail (file names, requirement ids,
 * repair counts, the solver's error) is read from the evidence; only the
 * wording around it is ours. A gate with no wording here falls back to the
 * reason exactly as the pipeline logged it.
 */
import { GATE_LABEL, type Candidate } from "./tessera";

type Record = { [k: string]: unknown };
const rec = (c: Candidate, key: string) => (c.gates.find((g) => g.key === key)?.record ?? null) as Record | null;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;
const quote = (s: string) => `“${s}”`;

export type PlainReason = {
  /** Short label for the check that stopped it: "G5 Every requirement tested". */
  gate: string;
  /** One or two plain sentences, true to the logged reason. */
  text: string;
  /** One short sentence, for the homepage. */
  brief: string;
  /** The check in a word: "G5", "Quota". */
  tag: string;
  /** The reason exactly as the pipeline logged it. */
  raw: string;
};

export function plainReason(c: Candidate): PlainReason | null {
  if (c.status !== "rejected" || !c.firstFailingGate) return null;
  const raw = c.reason ?? "";
  const gate = GATE_LABEL[c.firstFailingGate] ?? c.firstFailingGate;
  const r = rec(c, c.firstFailingGate);
  let text: string | null = null;
  let brief: string | null = null;
  let tag = c.firstFailingGate.split("_")[0];

  switch (c.firstFailingGate) {
    case "Precheck_shape": {
      const files = (r?.actual_files_changed as string[] | undefined) ?? c.filesChanged;
      const shape = (r?.task_shape as string | undefined) ?? c.shape;
      const violations = (r?.violations as string[] | undefined) ?? [];
      tag = "Shape";
      // The pipeline only raises this violation once the slots left must all go to multi-module tasks.
      if (violations.some((v) => v.startsWith("task must change behaviour across")) && files.length && shape) {
        tag = "Quota";
        brief = "Portfolio quota: remaining slots needed for multi-module tasks.";
        text = `${brief} The solution changed only ${plural(files.length, "file")} (${files.join(", ")}), which the shape check labelled ${quote(shape)}.`;
      }
      break;
    }
    case "G5": {
      const uncovered = (r?.uncovered_criteria as string[] | undefined) ?? [];
      if (uncovered.length) {
        brief = `Requirement ${uncovered.join(", ")} still had no test after ${plural(c.repairs, "repair")}.`;
        text = `${brief.slice(0, -1)}, so the instructions and the tests did not match.`;
      }
      break;
    }
    case "Harbor_official": {
      tag = "Harbor";
      const nop = r?.nop as { reward?: number | null; returncode?: number } | undefined;
      if (nop && nop.reward == null) {
        brief = "Harbor’s do-nothing run returned no score, where it must score 0.0.";
        text = `The official Harbor nop run (an agent that does nothing) returned no score${typeof nop.returncode === "number" ? ` and exited with code ${nop.returncode}` : ""}, where it must score 0.0. A package that cannot grade an empty attempt is not accepted.`;
      }
      break;
    }
    case "G7_solver": {
      const ev = (r?.evidence ?? {}) as { inconclusive?: boolean; grading?: { error?: string } };
      const error = ev.grading?.error ?? "";
      const notVerbatim = /FIND block not matched verbatim/.test(error);
      if (ev.inconclusive || r?.inconclusive) {
        brief = "Solver returned empty patch — rejected instead of guessed.";
        text = `Rejected: solver tooling failed, so we did not accept the task. ${
          notVerbatim
            ? `The blind solver's edit did not match the source text exactly (${quote("FIND block not matched verbatim")}), so it produced an empty patch`
            : "The blind solver produced an empty patch"
        }, even after a retry. The result is inconclusive: it does not show the task is unsolvable.`;
      }
      break;
    }
  }
  return { gate, tag, text: text ?? raw, brief: brief ?? text ?? raw, raw };
}
