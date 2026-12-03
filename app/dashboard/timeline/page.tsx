import type { Metadata } from "next";
import { dashboardMetadata } from "../_lib/page-metadata";
import { Alert } from "@/components/arc/alert/alert";
import { StatsBand } from "@/components/stats-band";
import { DitherSeriesBars } from "../_components/dither-charts";
import { PageHeader, Section, formatSeconds } from "../_components/page-parts";
import { CallTable, TaskTimeTable } from "../_components/timeline-tables";
import { timeline } from "../_lib/timeline";
import styles from "../dashboard.module.css";

export const metadata: Metadata = dashboardMetadata("/dashboard/timeline", "Run timeline — Tessera dashboard");

const int = new Intl.NumberFormat("en-US");

export default function Timeline() {
  const t = timeline();

  return (
    <main className={`${styles.page} ${styles.overview}`}>
      <PageHeader
        title="Run timeline"
        lede="Where the run's time and tokens went: each candidate in the order the pipeline tried it, then every model call in the order it was made."
      />

      <StatsBand
        label="Run totals"
        stats={[
          { label: "Wall time", value: Math.round(t.wallTimeS), suffix: "s", caption: formatSeconds(t.wallTimeS) },
          { label: "Time inside tasks", value: Math.round(t.taskTimeS), suffix: "s", caption: `Sum of the ${t.tasks.length} candidates' wall times` },
          { label: "Model calls", value: t.calls.length, caption: `${t.cacheHits} served from cache` },
          { label: "Tokens", value: t.tokens, caption: `${int.format(t.inputTokens)} in, ${int.format(t.outputTokens)} out` },
        ]}
      />

      <Section title="Candidates">
        <DitherSeriesBars
          label="Wall time of each candidate task, in run order, coloured by outcome"
          unit=" s"
          showValues
          series={[
            { key: "accepted", label: "Accepted", color: "blue" },
            { key: "rejected", label: "Rejected", color: "lightblue" },
          ]}
          details={[
            { key: "title", label: "Task" },
            { key: "tokensText", label: "Tokens" },
            { key: "costText", label: "Est. cost" },
          ]}
          data={t.tasks.map((c) => ({
            label: c.short,
            accepted: c.status === "accepted" ? c.wallTimeS : 0,
            rejected: c.status === "rejected" ? c.wallTimeS : 0,
            title: c.title,
            tokensText: int.format(c.tokens),
            costText: `$${c.costUsd.toFixed(4)}`,
          }))}
        />
      </Section>

      <section aria-label="Candidate details">
        <h2 className={styles.sectionTitle}>Candidate details</h2>
        <TaskTimeTable
          rows={t.tasks.map((c) => ({
            order: c.order,
            task: c.short,
            status: c.status,
            stoppedAt: c.stoppedAt,
            wallTimeS: c.wallTimeS,
            repairs: c.repairs,
            tokens: c.tokens,
            costUsd: c.costUsd,
          }))}
        />
      </section>

      <Section title="Model calls">
        <Alert tone="info" title="Calls are not tied to tasks" className={styles.compactAlert}>
          ledger.json records each call&apos;s model, tokens, cost, duration and a prompt hash, but no field that names
          the task it was for. So the calls are shown as one sequence, in the order the ledger lists them.
        </Alert>
        <div style={{ marginTop: 16 }}>
          <DitherSeriesBars
            label="Duration of each model call in seconds, in ledger order, coloured by model"
            unit=" s"
            series={t.models.map((m, i) => ({ key: m, label: m, color: i === 0 ? "blue" : i === 1 ? "lightblue" : "purple" }))}
            details={[
              { key: "tokensText", label: "Tokens in / out" },
              { key: "costText", label: "Cost" },
              { key: "cacheText", label: "Cache hit" },
            ]}
            data={t.calls.map((c) => ({
              label: String(c.order),
              ...Object.fromEntries(t.models.map((m) => [m, c.model === m ? c.durationS : 0])),
              tokensText: `${int.format(c.inputTokens)} / ${int.format(c.outputTokens)}`,
              costText: `$${c.costUsd.toFixed(4)}`,
              cacheText: c.cacheHit ? "Yes" : "No",
            }))}
          />
        </div>
        {t.totalsMatch ? (
          <p className={styles.caption}>
            Totals of these {t.calls.length} calls: {int.format(t.inputTokens)} input and {int.format(t.outputTokens)} output
            tokens, ${t.costUsd.toFixed(4)}. They match ledger.json and run_summary.json. Call durations add up to{" "}
            {formatSeconds(t.callTimeS)}.
          </p>
        ) : (
          <Alert tone="danger" title="These calls do not add up to the run totals">
            The sums of ledger.json entries differ from the totals in ledger.json or run_summary.json.
          </Alert>
        )}
      </Section>

      <section aria-label="Call details">
        <h2 className={styles.sectionTitle}>Call details</h2>
        <CallTable rows={t.calls.map((c) => ({ ...c, cache: c.cacheHit ? "Yes" : "No" }))} />
      </section>
    </main>
  );
}
