import { BarsSkeleton, Bone, CardSkeleton, HeaderSkeleton, PageSkeleton, SectionTitleSkeleton, StatsSkeleton, TableSkeleton } from "../_components/skeletons";
import styles from "../dashboard.module.css";

export default function Loading() {
  return (
    <PageSkeleton className={styles.overview} label="Loading the run timeline">
      <HeaderSkeleton title="Run timeline" />
      <StatsSkeleton count={4} />
      <CardSkeleton title="Time per task">
        <BarsSkeleton bars={9} />
      </CardSkeleton>
      <section aria-label="Task details">
        <SectionTitleSkeleton title="Task details" />
        <TableSkeleton rows={9} columns={7} />
      </section>
      <CardSkeleton title="Model calls">
        <Bone className="mb-4 h-14 w-full" />
        <BarsSkeleton bars={36} />
      </CardSkeleton>
      <section aria-label="Call details">
        <SectionTitleSkeleton title="Call details" />
        <TableSkeleton rows={10} columns={7} />
      </section>
    </PageSkeleton>
  );
}
