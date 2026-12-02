"use client";

import { Badge } from "@/components/arc/badge/badge";
import { SortableDataTable } from "@/components/arc/sortable-data-table/sortable-data-table";

export type ClaimRow = {
  id: string;
  claim: string;
  stated: string;
  recomputed: string;
  from: string;
  source: string;
  ok: boolean;
};

export function ClaimsTable({ rows }: { rows: ClaimRow[] }) {
  return (
    <SortableDataTable
      rows={rows}
      rowKey="id"
      caption="Each claim, as stated and as recomputed from the files"
      itemName={{ one: "claim", other: "claims" }}
      columns={[
        {
          key: "claim",
          label: "Claim",
          sortable: true,
          render: (_, r) => (
            <span style={{ display: "grid", gap: 2 }}>
              <span>{r.claim}</span>
              <span style={{ fontSize: "var(--text-xs)", color: "var(--text-muted)" }}>{r.source}</span>
            </span>
          ),
        },
        { key: "stated", label: "Stated", numeric: true },
        {
          key: "recomputed",
          label: "Recomputed from files",
          numeric: true,
          render: (_, r) => (
            <span style={{ display: "grid", gap: 2, justifyItems: "end" }}>
              <span>{r.recomputed}</span>
              <span style={{ fontSize: "var(--text-xs)", color: "var(--text-muted)", textAlign: "right" }}>{r.from}</span>
            </span>
          ),
        },
        {
          key: "ok",
          label: "Match",
          sortable: true,
          width: 110,
          render: (v) => (v ? <Badge tone="success" dot>Matches</Badge> : <Badge tone="danger" dot>Mismatch</Badge>),
        },
      ]}
    />
  );
}
