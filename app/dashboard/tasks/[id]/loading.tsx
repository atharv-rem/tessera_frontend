import { Bone, LinesSkeleton, PageSkeleton } from "../../_components/skeletons";
import styles from "../../dashboard.module.css";

/** The task's title and outcome aren't known until its id is read, so the whole header is a placeholder. */
export default function Loading() {
  return (
    <PageSkeleton className={`${styles.overview} ${styles.taskPage}`} label="Loading the task">
      <div className={styles.header}>
        <Bone className="h-7 w-24" />
        <div className={styles.titleRow}>
          <Bone className="h-9 w-3/5 min-w-[200px]" />
          <div className={styles.titleActions}>
            <Bone className="h-6 w-24" />
            <Bone className="h-8 w-48" />
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.gateExplorer}>
          <div className={styles.gateList}>
            <div className={styles.gateHead}>
              <h2 className={styles.sectionTitle}>Checks</h2>
            </div>
            {Array.from({ length: 9 }, (_, i) => (
              <div key={i} className="flex h-10 items-center gap-3">
                <Bone className="size-7 flex-none rounded-full" />
                <Bone style={{ width: `${45 + ((i * 11) % 35)}%` }} />
              </div>
            ))}
          </div>
          <div className={styles.gateDetail}>
            <div className={styles.gateHead}>
              <Bone className="h-5 w-40" />
              <Bone className="h-6 w-20" />
            </div>
            <LinesSkeleton lines={2} />
            <Bone className="h-80 w-full" />
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <div className="mb-4 flex h-10 items-center gap-5 overflow-hidden border-b border-[var(--border)]">
          {[0, 1, 2, 3].map((i) => (
            <Bone key={i} className="h-4 w-20 flex-none" />
          ))}
        </div>
        <Bone className="mb-4 h-6 w-1/2" />
        <LinesSkeleton lines={7} className="gap-1.5" />
      </div>
    </PageSkeleton>
  );
}
