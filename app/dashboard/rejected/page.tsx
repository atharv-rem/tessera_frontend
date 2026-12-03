import type { Metadata } from "next";
import { dashboardMetadata } from "../_lib/page-metadata";
import Link from "next/link";
import { Card } from "@/components/arc/card/card";
import { EmptyState } from "@/components/arc/empty-state/empty-state";
import { PageHeader, gateName } from "../_components/page-parts";
import { StatusPill } from "../_components/status-pill";
import { plainReason } from "../_lib/reasons";
import { candidates } from "../_lib/tessera";
import styles from "../dashboard.module.css";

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
        <div className={styles.cardGrid}>
          {rejected.map((c) => (
            <Card
              key={c.id}
              title={c.title}
              description={`${(plainReason(c)?.text ?? c.reason ?? "No reason recorded").replace(/[.\s]*$/, "")}. ${c.repairs} repair${c.repairs === 1 ? "" : "s"} tried.`}
              meta={<StatusPill status="rejected" label={gateName(c.firstFailingGate)} />}
              action={
                <Link href={`/dashboard/tasks/${c.short}`} prefetch className={`${styles.link} ${styles.smallLink}`}>
                  Open {c.short}
                </Link>
              }
            />
          ))}
        </div>
      ) : (
        <EmptyState title="Nothing was rejected" description="Every candidate in this run passed every check." />
      )}
    </main>
  );
}
