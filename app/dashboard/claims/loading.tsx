import { Bone, FilterBarSkeleton, HeaderSkeleton, PageSkeleton, TableSkeleton } from "../_components/skeletons";
import styles from "../dashboard.module.css";

export default function Loading() {
  return (
    <PageSkeleton label="Loading the claims audit">
      <HeaderSkeleton title="Claims audit" action={<Bone className="h-7 w-52" />} />
      <div className={styles.stack}>
        <FilterBarSkeleton />
        <TableSkeleton rows={8} columns={4} />
      </div>
    </PageSkeleton>
  );
}
