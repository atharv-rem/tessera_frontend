import type { Metadata } from "next";
import { dashboardMetadata } from "../_lib/page-metadata";
import { CandidatesTable } from "../_components/candidates-table";
import { PageHeader } from "../_components/page-parts";
import { toRow } from "../_lib/rows";
import { candidates } from "../_lib/tessera";
import styles from "../dashboard.module.css";

export const metadata: Metadata = dashboardMetadata("/dashboard/accepted", "Accepted — Tessera dashboard");

export default function Accepted() {
  const accepted = candidates().filter((c) => c.status === "accepted");
  return (
    <main className={styles.page}>
      <PageHeader
        title="Accepted"
        lede={`The ${accepted.length} tasks that passed every check. Each one can be downloaded as a ready-to-run Harbor package.`}
      />
      <CandidatesTable rows={accepted.map(toRow)} variant="accepted" />
    </main>
  );
}
