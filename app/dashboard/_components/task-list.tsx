import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { Badge } from "@/components/arc/badge/badge";
import { EmptyState } from "@/components/arc/empty-state/empty-state";
import type { Candidate } from "../_lib/tessera";
import { GATE_LABEL } from "../_lib/tessera";
import styles from "../dashboard.module.css";
import { IntentLink } from "./intent-link";

/** "G5 Every requirement tested" → "G5"; "Shape precheck" → "Shape". */
function gateCode(c: Candidate) {
  if (!c.firstFailingGate) return "None";
  const label = GATE_LABEL[c.firstFailingGate] ?? c.firstFailingGate;
  if (/^[GN]\d\b/.test(label)) return label.split(" ")[0];
  return label.replace(/ (precheck|official checks)$/, "");
}

export function TaskListCard({
  title,
  href,
  tasks,
  kind,
  empty,
}: {
  title: string;
  href: string;
  tasks: Candidate[];
  kind: "accepted" | "rejected";
  empty: { title: string; description: string };
}) {
  return (
    <section className={styles.taskCard} aria-label={title}>
      <header className={styles.taskCardHead}>
        <h2 className={styles.taskCardTitle}>
          {title}
          <span className={styles.taskCount}>{tasks.length}</span>
        </h2>
        <Link href={href} className={styles.taskViewAll}>
          View all <ArrowRight size={14} aria-hidden />
        </Link>
      </header>

      {tasks.length ? (
        <ul className={styles.taskRows}>
          {tasks.map((c) => (
            <li key={c.id}>
              <IntentLink href={`/dashboard/tasks/${c.short}`} className={styles.taskRow}>
                <span className={styles.taskId}>{c.short.replace(/^task_/, "")}</span>
                <span className={styles.taskText}>
                  <span className={styles.taskTitle}>{c.title}</span>
                  {kind === "accepted" ? (
                    <span className={`${styles.taskSub} ${styles.mono}`}>{c.module}</span>
                  ) : (
                    <span className={styles.taskSub} title={c.reason ?? undefined}>
                      {c.reason ?? `Stopped at ${GATE_LABEL[c.firstFailingGate!] ?? "an unknown check"}`}
                    </span>
                  )}
                </span>
                <span className={styles.taskMeta}>
                  {kind === "accepted" ? (
                    c.mutants ? (
                      <span className={styles.taskStat} title="Bugs caught">
                        <span className={styles.taskStatValue}>{c.mutants.killed}</span>/{c.mutants.total}
                        <span className={styles.taskStatLabel}>bugs caught</span>
                      </span>
                    ) : null
                  ) : (
                    <Badge tone="danger" size="sm" title={c.firstFailingGate ? GATE_LABEL[c.firstFailingGate] : undefined}>
                      {gateCode(c)}
                    </Badge>
                  )}
                  <ChevronRight size={16} className={styles.taskChevron} aria-hidden />
                </span>
              </IntentLink>
            </li>
          ))}
        </ul>
      ) : (
        <div className={styles.taskEmpty}>
          <EmptyState title={empty.title} description={empty.description} />
        </div>
      )}
    </section>
  );
}
