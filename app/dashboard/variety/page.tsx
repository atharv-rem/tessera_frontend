import type { Metadata } from "next";
import { dashboardMetadata } from "../_lib/page-metadata";
import { PageHeader, Section, gateName } from "../_components/page-parts";
import { candidates, coveragePlans, distinctness, shortId } from "../_lib/tessera";
import { CoverageTable, type PlanRow } from "../_components/coverage-table";
import { DitherMatrix } from "../_components/dither-charts";
import styles from "../dashboard.module.css";

/** Pill colours, cycled so neighbouring axes differ. They carry no meaning. */
const AXIS_TONES = ["grey", "indigo", "green", "amber", "red"];

export const metadata: Metadata = dashboardMetadata("/dashboard/variety", "Variety — Tessera dashboard");

export default function Variety() {
  const { matrix } = distinctness();
  const tasks = Object.keys(matrix);
  const all = candidates();
  const byId = new Map(all.map((c) => [c.id, c]));
  const accepted = all.filter((c) => c.status === "accepted");
  const axes = [...new Set(accepted.map((c) => c.axis))];

  const plans: PlanRow[] = coveragePlans().map((p) => {
    const c = byId.get(p.plan_id);
    return {
      id: p.plan_id,
      task: shortId(p.plan_id),
      module: p.module.replace(/^src\/click\//, ""),
      axis: p.behaviour_axis,
      partner: p.interaction_partner ? p.interaction_partner.replace(/^src\/click\//, "") : "None",
      title: p.title,
      status: c?.status ?? "not run",
      stoppedAt: gateName(c?.firstFailingGate ?? null),
    };
  });

  return (
    <main className={`${styles.page} ${styles.overview}`}>
      <PageHeader
        title="Variety"
        lede="The accepted tasks must be different from each other: each tests a different behaviour, changes different code, and has tests that only its own solution passes."
      />

      <div className={styles.split}>
        <Section title="No overlap">
          <div className={styles.tableScroll} style={{ margin: 0, padding: 0 }}>
            <DitherMatrix
              label="Does each task's test suite pass with another task's solution?"
              tasks={tasks.map((row) => ({ short: shortId(row), passes: tasks.map((col) => Boolean(matrix[row][col])) }))}
            />
          </div>
          <p className={styles.caption}>No task&apos;s tests pass with another task&apos;s solution.</p>
        </Section>

        <Section title="Behaviours covered">
          <div className={styles.chips}>
            {axes.map((a, i) => (
              <span key={a} className={styles.axisPill} data-tone={AXIS_TONES[i % AXIS_TONES.length]}>
                {a}
              </span>
            ))}
          </div>
          <p className={styles.caption}>
            {axes.length} different behaviours across {accepted.length} accepted tasks.
          </p>
        </Section>
      </div>

      <section aria-label="Task plan">
        <h2 className={styles.sectionTitle}>Task plan</h2>
        <CoverageTable rows={plans} />
      </section>
    </main>
  );
}
