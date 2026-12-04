import type { Metadata } from "next";
import { dashboardMetadata } from "../_lib/page-metadata";
import { MutationExplorer } from "../_components/mutation-explorer";
import { PageHeader } from "../_components/page-parts";
import { repairsFor } from "../_lib/run-log";
import { mutationRows } from "../_lib/tessera";
import styles from "../dashboard.module.css";

export const metadata: Metadata = dashboardMetadata("/dashboard/mutations", "Planted bugs — Tessera dashboard");

export default function Mutations() {
  const rows = mutationRows();
  const killed = rows.reduce((n, r) => n + r.mutants.filter((m) => m.killed).length, 0);
  const total = rows.reduce((n, r) => n + r.mutants.length, 0);
  const survivors = rows.flatMap((r) =>
    r.mutants
      .filter((m) => !m.killed)
      .map((m) => {
        // A repair the pipeline ran because of mutation survivors in this task, quoted from run.log.
        const repair = repairsFor(r.id).find((x) => x.gate === "G6");
        return {
          short: r.short,
          mutant: m.id,
          threshold: r.threshold,
          caught: r.mutants.filter((x) => x.killed).length,
          total: r.mutants.length,
          repairLine: repair ? { n: repair.line.n, text: repair.line.text.trim() } : null,
        };
      })
  );

  return (
    <main className={`${styles.page} ${styles.overview}`}>
      <PageHeader
        title="Planted bugs"
        lede="To test the tests, G6 plants small bugs (also called mutants) in each accepted task's solution, one at a time, and runs the tests. If the tests fail, the bug was caught. Click any square to see the bug."
      />
      <MutationExplorer
        rows={rows.map((r) => ({ short: r.short, title: r.title, threshold: r.threshold, mutants: r.mutants }))}
        killed={killed}
        total={total}
        survivors={survivors}
      />
    </main>
  );
}
