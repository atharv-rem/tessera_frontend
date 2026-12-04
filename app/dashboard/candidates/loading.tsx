import { FilterBarSkeleton, HeaderSkeleton, PageSkeleton, TableSkeleton } from "../_components/skeletons";
import styles from "../dashboard.module.css";

export default function Loading() {
  return (
    <PageSkeleton label="Loading the candidates">
      <HeaderSkeleton title="Candidates" />
      <div className={styles.stack}>
        <FilterBarSkeleton />
        <TableSkeleton rows={9} columns={6} />
      </div>
    </PageSkeleton>
  );
}
