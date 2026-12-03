import type { Metadata } from "next";
import { dashboardMetadata } from "../_lib/page-metadata";
import { LogStream, type LogLine } from "@/components/log-stream";
import { PageHeader } from "../_components/page-parts";
import { logLines, logTaskSummary, repairsFor } from "../_lib/run-log";
import { shortId } from "../_lib/tessera";
import styles from "../dashboard.module.css";

export const metadata: Metadata = dashboardMetadata("/dashboard/log", "Run log — Tessera dashboard");

export default function RunLog() {
  const lines = logLines();
  const outcome = new Map(logTaskSummary().map((t) => [t.task, t.accepted ? "accepted" : "rejected"] as const));
  // Repairs: each repair line, the failure that led to it and its synthesis notes.
  const repairLines = new Set(
    logTaskSummary().flatMap((t) => repairsFor(t.task).flatMap((r) => [r.line.n, ...r.failure.map((f) => f.n), ...r.notes.map((x) => x.n)]))
  );
  // Blank lines are left out; every other line of the file is shown.
  const rows: LogLine[] = lines
    .filter((l) => l.text.trim() !== "")
    .map((l) => {
      const failed = l.kind === "fail" || l.kind === "rejected";
      return {
        n: l.n,
        end: l.end,
        text: l.text,
        level: repairLines.has(l.n) ? "repair" : failed ? "fail" : l.kind === "pass" || l.kind === "accepted" ? "pass" : "output",
        failed,
        strong: l.kind === "accepted" || l.kind === "rejected" || l.opensTask,
        task: l.task ? shortId(l.task) : null,
        outcome: l.task ? outcome.get(l.task) ?? null : null,
        opensTask: l.opensTask,
      };
    });

  return (
    <main className={styles.page}>
      <PageHeader
        title="Run log"
        meta="The log was captured from an 80-column terminal, which wrapped long lines. Wrapped parts are joined back into one line here; the number on the left is the line in run.log where it starts."
      />
      <LogStream lines={rows} title="run.log" />
    </main>
  );
}
