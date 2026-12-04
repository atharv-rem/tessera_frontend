import { Bone, HeaderSkeleton, LinesSkeleton, PageSkeleton, StatsSkeleton } from "../_components/skeletons";
import styles from "../dashboard.module.css";

export default function Loading() {
  return (
    <PageSkeleton className={styles.overview} label="Loading the planted bugs">
      <HeaderSkeleton title="Planted bugs" lines={2} />
      <div className={styles.stack}>
        <StatsSkeleton count={4} />
        <div className={styles.mutationLayout}>
          <div className={styles.mutationList}>
            <div className={styles.mutationHead}>
              <Bone className="w-28" />
            </div>
            <ul className={styles.mutationRows}>
              {[0, 1, 2, 3, 4].map((i) => (
                <li key={i} className={styles.mutationRow}>
                  <div className={styles.mutationLabel}>
                    <Bone className="h-7 w-20 flex-none" />
                    <div className="min-w-0 flex-1">
                      <Bone className="w-3/4" />
                    </div>
                    <Bone className="h-5 w-20 flex-none" />
                  </div>
                  <div className={styles.mutantCells}>
                    {Array.from({ length: 10 }, (_, j) => (
                      <Bone key={j} className="size-[30px] rounded-md" />
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>
          <div className={`${styles.card} ${styles.mutantPanel}`}>
            <Bone className="mb-4 h-5 w-32" />
            <LinesSkeleton lines={4} />
            <Bone className="mt-4 h-32 w-full" />
          </div>
        </div>
      </div>
    </PageSkeleton>
  );
}
