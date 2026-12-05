"use client";

import { CalculatorIcon, CircleDotIcon, QuoteIcon, TextIcon } from "lucide-react";
import { useState } from "react";
import { EmptyState } from "@/components/arc/empty-state/empty-state";
import { FilterToolbar, type FilterChip, type FilterField } from "@/components/arc/filter-toolbar/filter-toolbar";
import { SortableDataTable, type DataColumn } from "@/components/arc/sortable-data-table/sortable-data-table";
import { StatusPill } from "./status-pill";
import styles from "../dashboard.module.css";

export type ClaimRow = {
  id: string;
  claim: string;
  stated: string;
  recomputed: string;
  from: string;
  source: string;
  ok: boolean;
};

const matchLabel = (r: ClaimRow) => (r.ok ? "Matches" : "Differs");

/** "All" is a real option, so the page opens with a filter that shows every claim. */
const ALL = "All";
const DEFAULT_FILTERS: FilterChip[] = [{ id: "match", label: "Match", value: ALL }];

const small: React.CSSProperties = { fontSize: "var(--text-xs)", color: "var(--text-muted)" };

const COLUMNS: DataColumn<ClaimRow>[] = [
  {
    key: "claim",
    label: "Claim",
    icon: <TextIcon />,
    sortable: true,
    width: 380,
    render: (_, r) => (
      <span style={{ display: "grid", gap: 2 }}>
        <span>{r.claim}</span>
        <span style={small}>{r.source}</span>
      </span>
    ),
  },
  { key: "stated", label: "README says", icon: <QuoteIcon />, numeric: false, width: 170 },
  {
    key: "recomputed",
    label: "Evidence files say",
    icon: <CalculatorIcon />,
    numeric: false,
    width: 400,
    render: (_, r) => (
      <span style={{ display: "grid", gap: 2 }}>
        <span>{r.recomputed}</span>
        <span style={small}>{r.from}</span>
      </span>
    ),
  },
  {
    key: "ok",
    label: "Match",
    icon: <CircleDotIcon />,
    sortable: true,
    width: 150,
    render: (_, r) => <StatusPill status={r.ok ? "accepted" : "rejected"} label={matchLabel(r)} />,
  },
];

export function ClaimsTable({ rows }: { rows: ClaimRow[] }) {
  const [filters, setFilters] = useState<FilterChip[]>(DEFAULT_FILTERS);

  const fields: FilterField[] = [
    {
      id: "match",
      label: "Match",
      options: [
        { value: ALL, label: ALL, hint: rows.length },
        ...[...new Set(rows.map(matchLabel))].sort().map((value) => ({ value, label: value, hint: rows.filter((r) => matchLabel(r) === value).length })),
      ],
    },
  ];

  const shown = rows.filter((r) => filters.every((f) => f.value === ALL || matchLabel(r) === f.value));

  return (
    <div className={styles.stack}>
      <div className={`${styles.filterBar} ${styles.filterBarLine}`} data-empty={filters.length ? undefined : ""}>
        <FilterToolbar
          filters={filters}
          onRemove={(id) => setFilters((f) => f.filter((x) => x.id !== id))}
          onClearAll={() => setFilters(DEFAULT_FILTERS)}
          addFilter={{ fields, onAdd: (chip) => setFilters((f) => [...f.filter((x) => x.id !== chip.id), chip]) }}
        />
      </div>
      {shown.length ? (
        // The table draws its own border, so it sits on the page without a card around it.
        <div className={`${styles.tableBare} ${styles.freezeFirst} ${styles.freezeOnPhone} ${styles.claimTable}`} style={{ "--table-min": "960px" } as React.CSSProperties}>
          <SortableDataTable
            rows={shown}
            columns={COLUMNS}
            rowKey="id"
            fold={false}
            caption="Each claim, as the README states it and as the evidence files show it"
            itemName={{ one: "claim", other: "claims" }}
          />
        </div>
      ) : (
        <EmptyState title="No claims match this filter" description="Remove the filter to see every claim." />
      )}
    </div>
  );
}
