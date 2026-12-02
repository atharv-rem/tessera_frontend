import type { CandidateRow } from "../_components/candidates-table";
import { GATE_LABEL, type Candidate } from "./tessera";

const fmt = (n: number | null | undefined) => (n == null ? "none" : n.toFixed(1));

/** A candidate as one table row: plain values only, so it can go to the browser. */
export function toRow(c: Candidate): CandidateRow {
  return {
    short: c.short,
    title: c.title,
    module: c.module,
    axis: c.axis,
    files: c.filesChanged.length,
    filesList: c.filesChanged.join(", "),
    shape: c.shape,
    repairs: c.repairs,
    status: c.status,
    stoppedAt: c.firstFailingGate ? GATE_LABEL[c.firstFailingGate] ?? c.firstFailingGate : "None",
    mutants: c.mutants ? `${c.mutants.killed} / ${c.mutants.total}` : "not run",
    f2p: c.g7 ? `${c.g7.f2pPassed} / ${c.g7.f2pTotal}` : "not run",
    harbor: c.harbor ? `${fmt(c.harbor.nop)} / ${fmt(c.harbor.oracle)}` : "not run",
    g7: c.g7 ? (c.g7.reward === 1 ? `Solved (${c.g7.attempts} attempt${c.g7.attempts === 1 ? "" : "s"})` : `Reward ${fmt(c.g7.reward)}`) : "not run",
  };
}
