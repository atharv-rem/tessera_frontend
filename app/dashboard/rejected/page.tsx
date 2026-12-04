import type { Metadata } from "next";
import { dashboardMetadata } from "../_lib/page-metadata";
import { EmptyState } from "@/components/arc/empty-state/empty-state";
import { PageHeader, gateName } from "../_components/page-parts";
import { StatusPill, TaskPill } from "../_components/status-pill";
import { plainReason } from "../_lib/reasons";
import { candidates } from "../_lib/tessera";
import styles from "../dashboard.module.css";
import { IntentLink } from "../_components/intent-link";

export const metadata: Metadata = dashboardMetadata("/dashboard/rejected", "Rejected — Tessera dashboard");

export default function Rejected() {
  const rejected = candidates().filter((c) => c.status === "rejected");
  return (
    <main className={styles.page}>
      <PageHeader
        title="Rejected"
        lede={`Tessera rejects tasks automatically. These are the ${rejected.length} it rejected in this run.`}
      />
      {rejected.length ? (
        <ul className={styles.rejectedGrid}>
          {rejected.map((c) => (
            <li key={c.id}>
              <article className={styles.rejectedCard}>
                <TaskPill id={c.short} />
                <h2 className={styles.rejectedTitle}>
                  <IntentLink href={`/dashboard/tasks/${c.short}`} className={styles.rejectedLink}>
                    {c.title}
                  </IntentLink>
                </h2>
                <p className={styles.rejectedReason}>
                  {`${(plainReason(c)?.text ?? c.reason ?? "No reason recorded").replace(/[.\s]*$/, "")}. ${c.repairs} repair${c.repairs === 1 ? "" : "s"} tried.`}
                </p>
                <div className={styles.rejectedCheck}>
                  <StatusPill status="rejected" label={gateName(c.firstFailingGate)} />
                </div>
              </article>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Nothing was rejected" description="Every candidate in this run passed every check." />
      )}
    </main>
  );
}
