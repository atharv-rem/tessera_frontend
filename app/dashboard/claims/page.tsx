import type { Metadata } from "next";
import { dashboardMetadata } from "../_lib/page-metadata";
import { Alert } from "@/components/arc/alert/alert";
import { ClaimsTable } from "../_components/claims-table";
import { PageHeader } from "../_components/page-parts";
import { StatusPill } from "../_components/status-pill";
import { claims } from "../_lib/claims";
import styles from "../dashboard.module.css";

export const metadata: Metadata = dashboardMetadata("/dashboard/claims", "Claims audit — Tessera dashboard");

const show = (v: unknown) => (v === null || v === undefined ? "Could not check" : typeof v === "boolean" ? (v ? "Yes" : "No") : String(v));

export default function Claims() {
  const list = claims();
  const bad = list.filter((c) => !c.ok);
  return (
    <main className={styles.page}>
      <PageHeader
        title="Claims audit"
        lede="Every headline number in the README, checked again against the raw evidence files when this site was built."
        action={bad.length ? undefined : <StatusPill status="accepted" label={`All ${list.length} claims match the files`} />}
      />
      {bad.length ? (
        <Alert tone="danger" title={`${bad.length} claim${bad.length === 1 ? " does" : "s do"} not match the files`}>
          {bad.map((c) => c.claim).join(", ")}
        </Alert>
      ) : null}
      <ClaimsTable rows={list.map((c) => ({ ...c, stated: show(c.stated), recomputed: show(c.recomputed) }))} />
    </main>
  );
}
