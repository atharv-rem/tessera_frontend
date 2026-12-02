import type { Metadata } from "next";
import { Accordion } from "@/components/arc/accordion/accordion";
import { CategoryBars } from "../_components/charts";
import { InlineMd, PageHeader, Section } from "../_components/page-parts";
import { GATE_ORDER, candidates, checkDocs, gateConfig, type GateKey } from "../_lib/tessera";
import styles from "../dashboard.module.css";

export const metadata: Metadata = { title: "Gates — Tessera dashboard" };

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
    <main className={styles.page}>
      <PageHeader
        title="Gates"
        lede={`Every candidate goes through these checks in order, cheapest first, and stops at the first failure. Counts are across all ${all.length} candidates.`}
      />

      <Section title="Rejections per gate">
        <CategoryBars
          label="Candidates rejected at each gate, in pipeline order"
          valueName="Rejected"
          orientation="horizontal"
          fill="var(--danger)"
          data={counts.map((c) => ({ label: c.label, value: c.failed }))}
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
                <dl className={styles.facts} style={{ gridTemplateColumns: "1fr" }}>
                  {doc ? (
                    <>
                      <div>
                        <dt>What it proves</dt>
                        <dd><InlineMd>{doc.proves}</InlineMd></dd>
                      </div>
                      <div>
                        <dt>How it checks</dt>
                        <dd><InlineMd>{doc.how}</InlineMd></dd>
                      </div>
                    </>
                  ) : null}
                  {limit ? (
                    <div>
                      <dt>Threshold (config.yaml)</dt>
                      <dd>{limit}</dd>
                    </div>
                  ) : null}
                </dl>
              ),
            };
          })}
        />
        <p className={styles.caption}>Descriptions come from docs/TECHNICAL_EXPLANATION.md, section 5.</p>
      </Section>
    </main>
  );
}
