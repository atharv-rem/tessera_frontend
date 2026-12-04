import { BarsSkeleton, Bone, CardSkeleton, HeaderSkeleton, LinesSkeleton, PageSkeleton } from "../_components/skeletons";
import styles from "../dashboard.module.css";

export default function Loading() {
  return (
    <PageSkeleton className={styles.overview} label="Loading the checks">
      <HeaderSkeleton title="Checks" />
      <CardSkeleton title="Tasks rejected at each check">
        <BarsSkeleton bars={10} />
        <LinesSkeleton lines={1} className="mt-3" />
      </CardSkeleton>
      <CardSkeleton title="Each check">
        <div className="border-t border-[var(--border)]">
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} className="flex h-12 items-center justify-between gap-5 border-b border-[var(--border)]">
              <Bone className="w-3/5 max-w-sm" />
              <Bone className="size-4 flex-none" />
            </div>
          ))}
        </div>
      </CardSkeleton>
    </PageSkeleton>
  );
}
