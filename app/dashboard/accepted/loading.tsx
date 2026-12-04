import { FilterBarSkeleton, HeaderSkeleton, PageSkeleton, TableSkeleton } from "../_components/skeletons";
import styles from "../dashboard.module.css";

export default function Loading() {
  return (
    <PageSkeleton label="Loading the accepted tasks">
      <HeaderSkeleton title="Accepted" />
      <div className={styles.stack}>
        <FilterBarSkeleton />
        <TableSkeleton rows={5} columns={6} />
      </div>
    </PageSkeleton>
  );
}
