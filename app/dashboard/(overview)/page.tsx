import type { Metadata } from "next";
import { dashboardMetadata } from "../_lib/page-metadata";
import { BracesIcon, DownloadIcon } from "lucide-react";
import { StatsBand } from "@/components/stats-band";
import { candidates, funnel, ledger } from "../_lib/tessera";
import { TaskListCard } from "../_components/task-list";
import { DitherBars, DitherDonut } from "../_components/dither-charts";
import { PageHeader, Section } from "../_components/page-parts";
import styles from "../dashboard.module.css";

export const metadata: Metadata = dashboardMetadata("/dashboard", "Dashboard — Tessera");

/** Short names for the funnel's stages, the same as the PDF report's. */
const STAGE: Record<string, string> = { all: "Written", pre: "Prechecks", g1g6: "Tests", harbor: "Harbor", n1: "New to Click", g7: "Solved" };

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
        lede="Every coding task Tessera wrote in one run. A task is accepted only if it passes every check."
        action={
          <>
            <a href="/dashboard/report.json" download="tessera-report.json" className={`${styles.downloadButton} ${styles.downloadButtonOutline}`}>
              <BracesIcon size={14} aria-hidden="true" />
              Download JSON
            </a>
            <a href="/dashboard/report.pdf" download="tessera-report.pdf" className={`${styles.downloadButton} ${styles.downloadButtonSolid}`}>
              <DownloadIcon size={14} aria-hidden="true" />
              Download report
            </a>
          </>
        }
      />

      <StatsBand
        label="Key numbers"
        stats={[
          { label: "Accepted", value: accepted.length, suffix: `of ${all.length}`, caption: `${rejected.length} candidates rejected` },
          { label: "Bugs caught", value: killed, suffix: `of ${mutants}`, caption: `${((killed / mutants) * 100).toFixed(1)}% of the bugs we planted` },
          { label: "Harbor checks", value: harborOk, suffix: `of ${accepted.length}`, caption: "Doing nothing scores 0, the right answer scores 1" },
          { label: "Blind solve", value: solved, suffix: `of ${accepted.length}`, caption: "Another AI solved it from the instructions alone" },
          { label: "Cost", value: Math.round(cost * 100), suffix: "¢", caption: `$${cost.toFixed(4)} estimated` },
        ]}
      />

      <div className={`${styles.split} ${styles.chartRow}`}>
        <Section title="Tasks left after each check">
          <DitherBars
            label="Tasks left after each check"
            valueName="Tasks"
            data={funnel().map((st) => ({ label: STAGE[st.key] ?? st.label, value: st.value }))}
          />
        </Section>
        <Section title="Outcome">
          <DitherDonut
            label="Tasks by outcome"
            totalLabel="Tasks"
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
