import type { Metadata } from "next";
import { Alert } from "@/components/arc/alert/alert";
import { ClaimsTable } from "../_components/claims-table";
import { PageHeader, Section } from "../_components/page-parts";
import { claims } from "../_lib/claims";
import styles from "../dashboard.module.css";

export const metadata: Metadata = { title: "Claims audit — Tessera dashboard" };

const show = (v: unknown) => (v === null || v === undefined ? "Could not recompute" : typeof v === "boolean" ? (v ? "Yes" : "No") : String(v));

export default function Claims() {
  const list = claims();
  const bad = list.filter((c) => !c.ok);
  return (
    <main className={styles.page}>
      <PageHeader
        title="Claims audit"
        lede="Every headline number in the README, recomputed from the evidence files when this site was built."
      />
      {bad.length ? (
        <Alert tone="danger" title={`${bad.length} claim${bad.length === 1 ? " does" : "s do"} not match the files`}>
          {bad.map((c) => c.claim).join(", ")}
        </Alert>
      ) : (
        <Alert tone="success" title={`All ${list.length} claims match the files`} />
      )}
      <Section>
        <div className={styles.tableScroll}>
          <ClaimsTable
            rows={list.map((c) => ({ ...c, stated: show(c.stated), recomputed: show(c.recomputed) }))}
          />
        </div>
      </Section>
      <p className={styles.caption}>
        Stated values live in data/claims.json, copied from the README. Recomputed values are worked out at build time
        from the files in data/tessera/.
      </p>
    </main>
  );
}
