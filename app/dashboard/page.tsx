import type { Metadata } from "next";
import Link from "next/link";
import { EmptyState } from "@/components/arc/empty-state/empty-state";
import { MetricCard } from "@/components/arc/metric-card/metric-card";
import { candidates, funnel, ledger, runMeta } from "./_lib/tessera";
import { CategoryBars, OutcomeDonut } from "./_components/charts";
import { PageHeader, Section, formatSeconds, gateName } from "./_components/page-parts";
import styles from "./dashboard.module.css";

/**
 * The space before "of" in the counters. Arc's display tracking swallows a
 * no-break space, so this uses an en space, which keeps its width.
 */
const GAP = "\u2002";

export const metadata: Metadata = { title: "Dashboard — Tessera" };

export default function Overview() {
  const meta = runMeta();
  const all = candidates();
  const accepted = all.filter((c) => c.status === "accepted");
  const rejected = all.filter((c) => c.status === "rejected");
  const killed = accepted.reduce((n, c) => n + (c.mutants?.killed ?? 0), 0);
  const mutants = accepted.reduce((n, c) => n + (c.mutants?.total ?? 0), 0);
  const harborOk = accepted.filter((c) => c.harbor?.nop === 0 && c.harbor?.oracle === 1).length;
  const solved = accepted.filter((c) => c.g7?.reward === 1).length;
  const cost = ledger().total_cost_usd;

  return (
    <main className={styles.page}>
      <PageHeader
        title="Overview"
        lede="One run of the Tessera pipeline: every candidate task it wrote, and the ones that survived every check."
        meta={
          <>
            <span>
              Run <span className={styles.mono}>{meta.runId}</span>
            </span>
            <span>
              {meta.repo} {meta.tag} @ <span className={styles.mono}>{meta.commit}</span>
            </span>
            <span>Wall time {formatSeconds(meta.wallTimeS)}</span>
          </>
        }
      />

      <section className={styles.kpis} aria-label="Key numbers">
        <MetricCard
          label="Accepted"
          value={accepted.length}
          suffix={`${GAP}of ${all.length}`}
          context={`${rejected.length} candidates rejected`}
        />
        <MetricCard
          label="Mutants caught"
          value={killed}
          suffix={`${GAP}of ${mutants}`}
          context={`${((killed / mutants) * 100).toFixed(1)}% across accepted tasks`}
        />
        <MetricCard
          label="Harbor checks"
          value={harborOk}
          suffix={`${GAP}of ${accepted.length}`}
          context="nop 0.0 and oracle 1.0"
        />
        <MetricCard
          label="Blind solve"
          value={solved}
          suffix={`${GAP}of ${accepted.length}`}
          context="Solved from instruction.md alone"
        />
        <MetricCard label="Cost" value={Math.round(cost * 100)} suffix="¢" context={`$${cost.toFixed(4)} estimated`} />
      </section>

      <div className={styles.split}>
        <Section title="Funnel">
          <CategoryBars
            label="Candidates left after each stage of the pipeline"
            valueName="Candidates"
            data={funnel().map((st) => ({ label: st.label.replace(/^Passed (\w)/, (_, c: string) => c.toUpperCase()), value: st.value }))}
          />
        </Section>
        <Section title="Accepted vs rejected">
          <OutcomeDonut
            label="Candidates by outcome"
            totalLabel="Candidates"
            data={[
              { label: "Accepted", value: accepted.length, color: "var(--success)" },
              { label: "Rejected", value: rejected.length, color: "var(--danger)" },
            ]}
          />
        </Section>
      </div>

      <div className={styles.split}>
        <Section title="Accepted tasks">
          {accepted.length ? (
            <ul className={styles.list}>
              {accepted.map((c) => (
                <li key={c.id}>
                  <Link href={`/dashboard/tasks/${c.short}`} className={styles.listItem}>
                    <span className={styles.listText}>
                      <span className={styles.listTitle}>{c.title}</span>
                      <span className={styles.listSub}>
                        {c.short} · {c.module}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No accepted tasks" description="No candidate passed every check in this run." />
          )}
        </Section>
        <Section title="Rejected tasks">
          {rejected.length ? (
            <ul className={styles.list}>
              {rejected.map((c) => (
                <li key={c.id}>
                  <Link href={`/dashboard/tasks/${c.short}`} className={styles.listItem}>
                    <span className={styles.listText}>
                      <span className={styles.listTitle}>{c.title}</span>
                      <span className={styles.listSub}>
                        {c.short} · stopped at {gateName(c.firstFailingGate)}
                      </span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No rejected tasks" description="Every candidate passed every check in this run." />
          )}
        </Section>
      </div>
    </main>
  );
}
