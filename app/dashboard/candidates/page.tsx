import type { Metadata } from "next";
import { dashboardMetadata } from "../_lib/page-metadata";
import { CandidatesTable } from "../_components/candidates-table";
import { PageHeader } from "../_components/page-parts";
import { toRow } from "../_lib/rows";
import { candidates } from "../_lib/tessera";
import styles from "../dashboard.module.css";

export const metadata: Metadata = dashboardMetadata("/dashboard/candidates", "Candidates — Tessera dashboard");

export default function Candidates() {
  const all = candidates();
  return (
    <main className={styles.page}>
      <PageHeader
        title="Candidates"
        lede={`All ${all.length} tasks the pipeline wrote in this run, accepted or not. Open a task to see every check it went through.`}
      />
      <CandidatesTable rows={all.map(toRow)} variant="all" />
    </main>
  );
}
