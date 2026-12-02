import type { Metadata } from "next";
import { Badge } from "@/components/arc/badge/badge";
import { PageHeader, Section, gateName } from "../_components/page-parts";
import { candidates, coveragePlans, distinctness, shortId } from "../_lib/tessera";
import { DataTable } from "../_components/data-table";
import styles from "../dashboard.module.css";

export const metadata: Metadata = { title: "Variety — Tessera dashboard" };

export default function Variety() {
  const { matrix } = distinctness();
  const tasks = Object.keys(matrix);
  const all = candidates();
  const byId = new Map(all.map((c) => [c.id, c]));
  const accepted = all.filter((c) => c.status === "accepted");
  const axes = [...new Set(accepted.map((c) => c.axis))];

  const plans = coveragePlans().map((p) => {
    const c = byId.get(p.plan_id);
    return {
      id: p.plan_id,
      task: shortId(p.plan_id),
      module: p.module.replace(/^src\/click\//, ""),
      axis: p.behaviour_axis,
      partner: p.interaction_partner ? p.interaction_partner.replace(/^src\/click\//, "") : "None",
      title: p.title,
      outcome: !c ? "Not run" : c.status === "accepted" ? "Accepted" : `Rejected at ${gateName(c.firstFailingGate)}`,
    };
  });

  return (
    <main className={styles.page}>
      <PageHeader
        title="Variety"
        lede="The accepted tasks have to differ from each other: different behaviour, different code, and tests that only one solution can pass."
      />

      <Section title="Distinctness">
        <div className={styles.tableScroll} style={{ margin: 0, padding: 0 }}>
          <div
            className={styles.matrix}
            style={{ gridTemplateColumns: `auto repeat(${tasks.length}, 56px)` }}
            role="table"
            aria-label="Does each task's test suite pass with another task's solution?"
          >
            <div role="columnheader" />
            {tasks.map((t) => (
              <div key={t} role="columnheader" className={styles.matrixHead}>
                {shortId(t).replace("task_", "")}
              </div>
            ))}
            {tasks.map((row) => (
              <div key={row} role="row" style={{ display: "contents" }}>
                <div role="rowheader" className={`${styles.matrixHead} ${styles.matrixRowHead}`}>
                  {shortId(row)}
                </div>
                {tasks.map((col) => {
                  const same = matrix[row][col];
                  return (
                    <div
                      key={col}
                      role="cell"
                      className={`${styles.matrixCell} ${same ? styles.matrixSame : ""}`}
                      title={`${shortId(row)} tests with ${shortId(col)} solution: ${same ? "pass" : "fail"}`}
                    >
                      {same ? "pass" : "fail"}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
        <p className={styles.caption}>No two tasks&apos; tests pass with another task&apos;s solution.</p>
      </Section>

      <Section title="Behaviour axes">
        <div className={styles.chips}>
          {axes.map((a) => (
            <Badge key={a} pill>
              {a}
            </Badge>
          ))}
        </div>
        <p className={styles.caption}>
          {axes.length} different behaviour axes across {accepted.length} accepted tasks.
        </p>
      </Section>

      <Section title="Coverage plan">
        <DataTable
          rows={plans}
          rowKey="id"
          caption="Every plan the pipeline made and what became of it"
          defaultSort={{ key: "task", direction: "asc" }}
          minWidth={1240}
          columns={[
            { key: "task", label: "Task", sortable: true, width: 96 },
            { key: "module", label: "Module", sortable: true, width: 160, format: "nowrap" },
            { key: "axis", label: "Behaviour axis", sortable: true, width: 250, format: "nowrap" },
            { key: "partner", label: "Partner", sortable: true, width: 160, format: "nowrap" },
            { key: "title", label: "Title", width: 280 },
            { key: "outcome", label: "Outcome", sortable: true, width: 290, format: "outcome" },
          ]}
        />
      </Section>
    </main>
  );
}
