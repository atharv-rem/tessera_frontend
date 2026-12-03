import { CheckIcon, ListChecksIcon, ShieldCheckIcon, SlidersHorizontalIcon } from "lucide-react";
import type { Metadata } from "next";
import { dashboardMetadata } from "../_lib/page-metadata";
import { Accordion } from "@/components/arc/accordion/accordion";
import { DitherBars } from "../_components/dither-charts";
import { InlineMd, PageHeader, Section } from "../_components/page-parts";
import { GATE_ORDER, candidates, checkDocs, gateConfig, type GateKey } from "../_lib/tessera";
import styles from "../dashboard.module.css";

export const metadata: Metadata = dashboardMetadata("/dashboard/gates", "Gates — Tessera dashboard");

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
      return `At least ${g.base_fail_ratio_min} of the feature tests fail on unchanged Click, with at least ${g.fail_to_pass_min_count} fail-to-pass tests. Below ${g.base_fail_ratio_repair_min} the task is rejected at once.`;
    case "G4":
      return `${g.determinism_runs} runs with identical results.`;
    case "G6":
      return `At least ${Math.round(g.mutation_kill_threshold * 100)}% of mutants caught.`;
    case "Harbor_official": {
      const [nop, oracle] = [...(docRow(key)?.how ?? "").matchAll(/must score `([\d.]+)`/g)].map((m) => m[1]);
      return nop && oracle ? `nop must score ${nop} and oracle ${oracle}.` : null;
    }
    case "G7_solver":
      return `${g.solver_attempts} attempts.`;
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
        title="Gates"
        lede={`Every candidate goes through these checks in order, cheapest first, and stops at the first failure. Counts are across all ${all.length} candidates.`}
      />

      <Section title="Rejections per gate">
        <DitherBars
          label="Candidates rejected at each gate, in pipeline order"
          valueName="Rejected"
          scroll
          data={counts.map((c) => ({ label: c.label, tick: shortGate(c.key), value: c.failed }))}
        />
        <p className={styles.caption}>
          {counts.reduce((n, c) => n + c.failed, 0)} of {all.length} candidates were rejected:{" "}
          {counts.filter((c) => c.failed).map((c) => `${c.label} (${c.failed})`).join(", ")}.
        </p>
      </Section>

      <Section title="Each gate">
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
                          <h3 className={styles.gateLabel}>What it proves</h3>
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
                        Threshold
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
