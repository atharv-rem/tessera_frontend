import { CheckIcon, ListChecksIcon, ShieldCheckIcon, SlidersHorizontalIcon } from "lucide-react";
import type { Metadata } from "next";
import { dashboardMetadata } from "../_lib/page-metadata";
import { Accordion } from "@/components/arc/accordion/accordion";
import { DitherBars } from "../_components/dither-charts";
import { InlineMd, PageHeader, Section } from "../_components/page-parts";
import { GATE_ORDER, candidates, checkDocs, gateConfig, type GateKey } from "../_lib/tessera";
import styles from "../dashboard.module.css";

export const metadata: Metadata = dashboardMetadata("/dashboard/gates", "Checks — Tessera dashboard");

/** Which row of the checks table in TECHNICAL_EXPLANATION.md describes each gate. */
function docRow(key: GateKey) {
  const rows = checkDocs();
  const prefix = key.startsWith("Precheck") ? "**Prechecks**" : key.startsWith("Harbor") ? "**Harbor**" : `**${key.split("_")[0]}**`;
  return rows.find((r) => r.name.startsWith(prefix));
}

function threshold(key: GateKey): string | null {
  const g = gateConfig();
  switch (key) {
    case "Precheck_base_ratio":
      return `At least ${g.base_fail_ratio_min} of the feature tests must fail on Click before the fix, and at least ${g.fail_to_pass_min_count} must go from failing to passing. Below ${g.base_fail_ratio_repair_min} the task is rejected straight away.`;
    case "G4":
      return `${g.determinism_runs} runs must all give the same result.`;
    case "G6":
      return `The tests must catch at least ${Math.round(g.mutation_kill_threshold * 100)}% of the planted bugs.`;
    case "Harbor_official": {
      const [nop, oracle] = [...(docRow(key)?.how ?? "").matchAll(/must score `([\d.]+)`/g)].map((m) => m[1]);
      return nop && oracle ? `Doing nothing (nop) must score ${nop}, and the right answer (oracle) must score ${oracle}.` : null;
    }
    case "G7_solver":
      return `The solver gets ${g.solver_attempts} attempts.`;
    default:
      return null;
  }
}

/** The "How" cell is one long paragraph; each of its sentences is a separate check. */
const sentences = (text: string) => text.split(/(?<=\.)\s+(?=[A-Z])/);

/** Axis labels: "Precheck_base_ratio" -> "base", "G7_solver" -> "G7". The tooltip shows the full name. */
function shortGate(key: GateKey) {
  return key.startsWith("Precheck_") ? key.split("_")[1] : key.split("_")[0];
}

export default function Gates() {
  const all = candidates();
  const counts = GATE_ORDER.map((key) => {
    const statuses = all.map((c) => c.gates.find((g) => g.key === key)!);
    return {
      key,
      label: statuses[0]?.label ?? key,
      passed: statuses.filter((g) => g.status === "passed").length,
      failed: statuses.filter((g) => g.status === "failed").length,
      notRun: statuses.filter((g) => g.status === "not_run").length,
    };
  });

  return (
    <main className={`${styles.page} ${styles.overview}`}>
      <PageHeader
        title="Checks"
        lede={`Each task goes through these checks in order, cheapest first, and stops at the first one it fails. Counts cover all ${all.length} tasks.`}
      />

      <Section title="Tasks rejected at each check">
        <DitherBars
          label="Tasks rejected at each check, in order"
          valueName="Rejected"
          scroll
          data={counts.map((c) => ({ label: c.label, tick: shortGate(c.key), value: c.failed }))}
        />
        <p className={styles.caption}>
          {counts.reduce((n, c) => n + c.failed, 0)} of {all.length} tasks were rejected:{" "}
          {counts.filter((c) => c.failed).map((c) => `${c.label} (${c.failed})`).join(", ")}.
        </p>
      </Section>

      <Section title="Each check">
        <Accordion
          defaultOpen={-1}
          items={counts.map((c) => {
            const doc = docRow(c.key);
            const limit = threshold(c.key);
            return {
              title: `${c.label}: ${c.passed} passed, ${c.failed} rejected, ${c.notRun} not run`,
              content: (
                <div className={styles.gateDoc}>
                  {doc ? (
                    <>
                      <div className={styles.gateProves}>
                        <ShieldCheckIcon size={18} aria-hidden="true" />
                        <div>
                          <h3 className={styles.gateLabel}>What it shows</h3>
                          <p>
                            <InlineMd>{doc.proves}</InlineMd>
                          </p>
                        </div>
                      </div>
                      <div>
                        <h3 className={styles.gateLabel}>
                          <ListChecksIcon size={14} aria-hidden="true" />
                          How it checks
                        </h3>
                        <ul className={styles.gateChecks}>
                          {sentences(doc.how).map((sentence) => (
                            <li key={sentence}>
                              <CheckIcon size={14} aria-hidden="true" />
                              <span>
                                <InlineMd>{sentence}</InlineMd>
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </>
                  ) : null}
                  {limit ? (
                    <div className={styles.gateLimit}>
                      <h3 className={styles.gateLabel}>
                        <SlidersHorizontalIcon size={14} aria-hidden="true" />
                        Pass mark
                        <span className={`${styles.mono} ${styles.gateSource}`}>config.yaml</span>
                      </h3>
                      <p>{limit}</p>
                    </div>
                  ) : null}
                </div>
              ),
            };
          })}
        />
      </Section>
    </main>
  );
}
