import { BarsSkeleton, Bone, CardSkeleton, DonutSkeleton, HeaderSkeleton, PageSkeleton, StatsSkeleton, TaskListSkeleton } from "../_components/skeletons";
import styles from "../dashboard.module.css";

export default function Loading() {
  return (
    <PageSkeleton className={styles.overview} label="Loading the overview">
      <HeaderSkeleton
        title="Overview"
        action={
          <div className="flex flex-wrap items-center gap-2">
            <Bone className="h-8 w-32" />
            <Bone className="h-8 w-36" />
          </div>
        }
      />
      <StatsSkeleton count={5} />
      <div className={`${styles.split} ${styles.chartRow}`}>
        <CardSkeleton title="Tasks left after each check">
          <BarsSkeleton />
        </CardSkeleton>
        <CardSkeleton title="Outcome">
          <DonutSkeleton />
        </CardSkeleton>
      </div>
      <div className={styles.split}>
        <TaskListSkeleton title="Accepted tasks" rows={5} />
        <TaskListSkeleton title="Rejected tasks" rows={4} />
      </div>
    </PageSkeleton>
  );
}
