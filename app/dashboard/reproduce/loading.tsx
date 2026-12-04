import { Bone, CardSkeleton, HeaderSkeleton, LinesSkeleton, PageSkeleton } from "../_components/skeletons";
import styles from "../dashboard.module.css";

export default function Loading() {
  return (
    <PageSkeleton className={`${styles.overview} ${styles.reproduce}`} label="Loading the steps to reproduce">
      <HeaderSkeleton title="Reproduce" />
      <div className="overflow-hidden rounded-[var(--radius-surface)] border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex h-10 items-center gap-2 border-b border-[var(--border)] bg-[var(--surface-muted)] px-3">
          <Bone className="size-4" />
          <Bone className="w-28" />
        </div>
        <LinesSkeleton lines={6} className="px-3 py-2" />
      </div>
      <CardSkeleton title="Past checks">
        <div className="grid gap-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex gap-3">
              <Bone className="mt-1 size-3 flex-none rounded-full" />
              <LinesSkeleton lines={2} className="flex-1" />
            </div>
          ))}
        </div>
      </CardSkeleton>
      <div className={styles.split}>
        <CardSkeleton title="Honesty notes">
          <div className="grid gap-2">
            <Bone className="h-16 w-full" />
            <Bone className="h-16 w-full" />
          </div>
          <LinesSkeleton lines={6} className="mt-4 gap-3" />
        </CardSkeleton>
        <CardSkeleton title="Evidence folder">
          <div className="grid gap-2">
            {Array.from({ length: 12 }, (_, i) => (
              <div key={i} className="flex h-5 items-center gap-2" style={{ paddingLeft: (i % 3) * 16 }}>
                <Bone className="size-4 flex-none" />
                <Bone style={{ width: `${30 + ((i * 13) % 35)}%` }} />
              </div>
            ))}
          </div>
        </CardSkeleton>
      </div>
    </PageSkeleton>
  );
}
