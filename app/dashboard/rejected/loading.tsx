import { Bone, HeaderSkeleton, LinesSkeleton, PageSkeleton } from "../_components/skeletons";
import styles from "../dashboard.module.css";

export default function Loading() {
  return (
    <PageSkeleton label="Loading the rejected tasks">
      <HeaderSkeleton title="Rejected" />
      <ul className={styles.rejectedGrid}>
        {[0, 1, 2, 3].map((i) => (
          <li key={i}>
            <div className={styles.rejectedCard}>
              <Bone className="h-7 w-20" />
              <Bone className="mt-3 h-5 w-full" />
              <Bone className="mt-1.5 h-5 w-2/3" />
              <LinesSkeleton lines={3} className="mt-2 w-full" />
              <div className={styles.rejectedCheck}>
                <Bone className="h-7 w-28" />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </PageSkeleton>
  );
}
