import { Bone, HeaderSkeleton, LinesSkeleton, PageSkeleton, SectionTitleSkeleton, StatsSkeleton, TableSkeleton } from "../_components/skeletons";
import styles from "../dashboard.module.css";

export default function Loading() {
  return (
    <PageSkeleton className={styles.overview} label="Loading cost and models">
      <HeaderSkeleton title="Cost & models" />
      <StatsSkeleton count={5} />
      <section aria-label="By model">
        <SectionTitleSkeleton title="By model" />
        <TableSkeleton rows={3} columns={7} footer={false} />
      </section>
      <div className={styles.modelGrid}>
        {[0, 1, 2].map((i) => (
          <div key={i} className={styles.modelCard}>
            <div className={styles.modelHead}>
              <Bone className="h-5 w-32" />
              <Bone className="h-7 w-36" />
            </div>
            <LinesSkeleton lines={5} className="mt-3" />
          </div>
        ))}
      </div>
    </PageSkeleton>
  );
}
