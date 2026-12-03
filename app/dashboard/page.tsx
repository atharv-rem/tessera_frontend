import type { Metadata } from "next";
import { dashboardMetadata } from "./_lib/page-metadata";
import { DownloadIcon } from "lucide-react";
import { StatsBand } from "@/components/stats-band";
import { candidates, funnel, ledger } from "./_lib/tessera";
import { TaskListCard } from "./_components/task-list";
import { DitherBars, DitherDonut } from "./_components/dither-charts";
import { PageHeader, Section } from "./_components/page-parts";
import styles from "./dashboard.module.css";

export const metadata: Metadata = dashboardMetadata("/dashboard", "Dashboard — Tessera");

export default function Overview() {
  const all = candidates();
  const accepted = all.filter((c) => c.status === "accepted");
  const rejected = all.filter((c) => c.status === "rejected");
  const killed = accepted.reduce((n, c) => n + (c.mutants?.killed ?? 0), 0);
  const mutants = accepted.reduce((n, c) => n + (c.mutants?.total ?? 0), 0);
  const harborOk = accepted.filter((c) => c.harbor?.nop === 0 && c.harbor?.oracle === 1).length;
  const solved = accepted.filter((c) => c.g7?.reward === 1).length;
  const cost = ledger().total_cost_usd;

  return (
    <main className={`${styles.page} ${styles.overview}`}>
      <PageHeader
        title="Overview"
        lede="One run of the Tessera pipeline: every candidate task it wrote, and the ones that survived every check."
        action={
          <a href="/dashboard/report.json" download="tessera-report.json" className={`${styles.downloadButton} ${styles.downloadButtonOutline}`}>
            <DownloadIcon size={14} aria-hidden="true" />
            Download report
          </a>
        }
      />

      <StatsBand
        label="Key numbers"
        stats={[
          { label: "Accepted", value: accepted.length, suffix: `of ${all.length}`, caption: `${rejected.length} candidates rejected` },
          { label: "Mutants caught", value: killed, suffix: `of ${mutants}`, caption: `${((killed / mutants) * 100).toFixed(1)}% across accepted tasks` },
          { label: "Harbor checks", value: harborOk, suffix: `of ${accepted.length}`, caption: "nop 0.0 and oracle 1.0" },
          { label: "Blind solve", value: solved, suffix: `of ${accepted.length}`, caption: "Solved from instruction.md alone" },
          { label: "Cost", value: Math.round(cost * 100), suffix: "¢", caption: `$${cost.toFixed(4)} estimated` },
        ]}
      />

      <div className={`${styles.split} ${styles.chartRow}`}>
        <Section title="Funnel">
          <DitherBars
            label="Candidates left after each stage of the pipeline"
            valueName="Candidates"
            data={funnel().map((st) => ({ label: st.label.replace(/^Passed (\w)/, (_, c: string) => c.toUpperCase()), value: st.value }))}
          />
        </Section>
        <Section title="Accepted vs rejected">
          <DitherDonut
            label="Candidates by outcome"
            totalLabel="Candidates"
            data={[
              { key: "accepted", label: "Accepted", value: accepted.length, color: "blue" },
              { key: "rejected", label: "Rejected", value: rejected.length, color: "lightblue" },
            ]}
          />
        </Section>
      </div>

      <div className={styles.split}>
        <TaskListCard
          title="Accepted tasks"
          href="/dashboard/accepted"
          tasks={accepted}
          kind="accepted"
          empty={{ title: "No accepted tasks", description: "No candidate passed every check in this run." }}
        />
        <TaskListCard
          title="Rejected tasks"
          href="/dashboard/rejected"
          tasks={rejected}
          kind="rejected"
          empty={{ title: "No rejected tasks", description: "Every candidate passed every check in this run." }}
        />
      </div>
    </main>
  );
}
