import { Bone, CardSkeleton, FilterBarSkeleton, HeaderSkeleton, LinesSkeleton, PageSkeleton, SectionTitleSkeleton, TableSkeleton } from "../_components/skeletons";
import styles from "../dashboard.module.css";

export default function Loading() {
  return (
    <PageSkeleton className={styles.overview} label="Loading task variety">
      <HeaderSkeleton title="Variety" lines={2} />
      <div className={styles.split}>
        <CardSkeleton title="No overlap">
          {/* A column of row labels, then one square for each pair of accepted tasks. */}
          <div className="grid grid-cols-6 gap-1">
            {Array.from({ length: 36 }, (_, i) => (
              <Bone key={i} className="h-10" />
            ))}
          </div>
          <LinesSkeleton lines={1} className="mt-3" />
        </CardSkeleton>
        <CardSkeleton title="Behaviours covered">
          <div className={styles.chips}>
            {[176, 144, 192, 128, 160].map((width) => (
              <Bone key={width} className="h-8 max-w-full rounded-lg" style={{ width }} />
            ))}
          </div>
          <LinesSkeleton lines={1} className="mt-3" />
        </CardSkeleton>
      </div>
      <section aria-label="Task plan">
        <SectionTitleSkeleton title="Task plan" />
        <div className={styles.stack}>
          <FilterBarSkeleton />
          <TableSkeleton rows={9} columns={6} />
        </div>
      </section>
    </PageSkeleton>
  );
}
