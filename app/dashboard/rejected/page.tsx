import type { Metadata } from "next";
import Link from "next/link";
import { Badge } from "@/components/arc/badge/badge";
import { Card } from "@/components/arc/card/card";
import { EmptyState } from "@/components/arc/empty-state/empty-state";
import { PageHeader, gateName } from "../_components/page-parts";
import { candidates } from "../_lib/tessera";
import styles from "../dashboard.module.css";

export const metadata: Metadata = { title: "Rejected — Tessera dashboard" };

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
              description={`${(c.reason ?? "No reason recorded").replace(/[.\s]*$/, "")}. ${c.repairs} repair${c.repairs === 1 ? "" : "s"} tried.`}
              meta={<Badge tone="danger">{gateName(c.firstFailingGate)}</Badge>}
              action={
                <Link href={`/dashboard/tasks/${c.short}`} className={`${styles.link} ${styles.smallLink}`}>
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
