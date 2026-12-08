import { Bone, HeaderSkeleton, LinesSkeleton, PageSkeleton } from "../_components/skeletons";
import styles from "../dashboard.module.css";

export default function Loading() {
  return (
    <PageSkeleton className={`${styles.overview} ${styles.reproduce}`} label="Loading the terminal">
      <HeaderSkeleton title="Terminal" meta />
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
        <div className="overflow-hidden rounded-[var(--radius-surface)] border border-[var(--border)] bg-[var(--surface)]">
          <div className="flex h-10 items-center gap-2 border-b border-[var(--border)] bg-[var(--surface-muted)] px-3">
            <Bone className="size-4" />
            <Bone className="w-40" />
          </div>
          <LinesSkeleton lines={4} className="h-[min(62vh,560px)] px-3 py-2" />
        </div>
        <div className="rounded-[var(--radius-surface)] border border-[var(--border)] bg-[var(--surface)] p-3">
          <LinesSkeleton lines={10} className="gap-3" />
        </div>
      </div>
    </PageSkeleton>
  );
}
