/**
 * What the Terminal page's copy of the Tessera menu (factory/ui.py, opened by bare `tessera`)
 * needs: everything the real menu reads from committed files, read at build time by
 * tessera-menu.ts. No server imports: the client component reads these types.
 */

export type GateRow = { label: string; passed: boolean | null; detail: string };

export type MenuTask = {
  name: string;
  accepted: boolean | null;
  /** "accepted", "rejected" or "no report", as the sample list shows it. */
  status: string;
  difficulty: string;
  gates: GateRow[];
  /** Path of a POST_AUDIT_NOTE.md beside the report, if there is one. */
  postAuditNote: string | null;
};

export type MenuFile = { path: string; text: string; lines: number };

export type MenuSample = MenuTask & {
  dir: string;
  instruction: MenuFile;
  testLists: { path: string; count: number | null; meaning: string }[];
  feature: MenuFile[];
  files: { path: string; size: number }[];
  toml: MenuFile | null;
  patch: string;
};

export type MenuRejected = MenuTask & {
  dir: string;
  title: string;
  reason: string;
  firstFailingGate: string;
  requirements: MenuFile | null;
  patch: string | null;
};

export type ReportRunRow = { src: string; runId: string; accRej: string; dist: string; tokens: string; cost: string; time: string };
export type ReportTaskRow = { task: string; shape: string; mutants: string; nopOracle: string; solver: string };

/** A command's output, recorded in the clean-container log. */
export type RecordedOutput = { lines: string[]; durationS: number | null; logStep: string };

export type MenuData = {
  version: string;
  samplesDir: string;
  latest: { accepted: number; targeted: number; rejected: number } | null;
  samples: MenuSample[];
  rejected: MenuRejected[];
  report: { files: number; runs: ReportRunRow[]; tasks: ReportTaskRow[] };
  recorded: { doctor: RecordedOutput | null; pytest: RecordedOutput | null; verify: RecordedOutput | null; replay: RecordedOutput | null };
};
