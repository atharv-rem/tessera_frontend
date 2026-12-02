"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Badge } from "@/components/arc/badge/badge";
import { EmptyState } from "@/components/arc/empty-state/empty-state";
import { FilterToolbar, type FilterChip, type FilterField } from "@/components/arc/filter-toolbar/filter-toolbar";
import { SortableDataTable, type DataColumn } from "@/components/arc/sortable-data-table/sortable-data-table";
import styles from "../dashboard.module.css";

export type CandidateRow = {
  short: string;
  title: string;
  module: string;
  axis: string;
  files: number;
  filesList: string;
  shape: string;
  repairs: number;
  status: "accepted" | "rejected";
  stoppedAt: string;
  // Accepted-only columns
  mutants?: string;
  f2p?: string;
  harbor?: string;
  g7?: string;
};

type Props = { rows: CandidateRow[]; variant: "all" | "accepted" };

const shortModule = (m: string) => m.replace(/^src\/click\//, "");

export function CandidatesTable({ rows, variant }: Props) {
  const [filters, setFilters] = useState<FilterChip[]>([]);

  // Each filter field reads one property; chips carry the option's label.
  const defs = useMemo(() => {
    const status = (v: string) => (v === "accepted" ? "Accepted" : "Rejected");
    const all = [
      { id: "status", label: "Status", pick: (r: CandidateRow) => r.status, show: status },
      { id: "module", label: "Module", pick: (r: CandidateRow) => r.module, show: shortModule },
      { id: "axis", label: "Behaviour axis", pick: (r: CandidateRow) => r.axis, show: (v: string) => v },
    ];
    return variant === "all" ? all : all.slice(1);
  }, [variant]);

  const fields = useMemo<FilterField[]>(
    () =>
      defs.map((d) => ({
        id: d.id,
        label: d.label,
        options: [...new Set(rows.map(d.pick))].sort().map((value) => ({
          value,
          label: d.show(value),
          hint: rows.filter((r) => d.pick(r) === value).length,
        })),
      })),
    [defs, rows]
  );

  const shown = rows.filter((r) =>
    filters.every((f) => {
      const d = defs.find((x) => x.id === f.id);
      return !d || d.show(d.pick(r)) === f.value;
    })
  );

  const columns: DataColumn<CandidateRow>[] = [
    {
      key: "short",
      label: "Task",
      sortable: true,
      width: 104,
      render: (_, r) => (
        <Link href={`/dashboard/tasks/${r.short}`} className={`${styles.link} ${styles.nowrap}`}>
          {r.short}
        </Link>
      ),
    },
    { key: "title", label: "Title", sortable: true, width: 260 },
    // The columns that answer "did it pass, and why not" come first, so they're on screen without scrolling.
    ...(variant === "all"
      ? ([
          {
            key: "status",
            label: "Status",
            sortable: true,
            width: 120,
            render: (v) =>
              v === "accepted" ? <Badge tone="success" dot>Accepted</Badge> : <Badge tone="danger" dot>Rejected</Badge>,
          },
          { key: "stoppedAt", label: "First failing gate", sortable: true, width: 220 },
        ] satisfies DataColumn<CandidateRow>[])
      : ([
          { key: "mutants", label: "Mutants caught", numeric: true, width: 140 },
          { key: "f2p", label: "F2P passed", numeric: true, width: 120 },
          { key: "harbor", label: "nop / oracle", width: 130, render: (v) => <span className={styles.nowrap}>{String(v)}</span> },
          { key: "g7", label: "G7", width: 200, render: (v) => <span className={styles.nowrap}>{String(v)}</span> },
        ] satisfies DataColumn<CandidateRow>[])),
    { key: "module", label: "Module", sortable: true, width: 140, render: (v) => <span className={styles.nowrap}>{shortModule(String(v))}</span> },
    { key: "axis", label: "Behaviour axis", sortable: true, width: 230, render: (v) => <span className={styles.nowrap}>{String(v)}</span> },
    ...(variant === "all"
      ? ([
          { key: "shape", label: "Shape", sortable: true, width: 200, render: (v) => <span className={styles.nowrap}>{String(v)}</span> },
          {
            key: "files",
            label: "Files changed",
            sortable: true,
            numeric: true,
            width: 120,
            render: (v, r) => <span title={r.filesList}>{String(v)}</span>,
          },
        ] satisfies DataColumn<CandidateRow>[])
      : []),
    { key: "repairs", label: "Repairs", sortable: true, numeric: true, width: 96 },
  ];

  return (
    <div className={styles.stack}>
      <FilterToolbar
        filters={filters}
        onRemove={(id) => setFilters((f) => f.filter((x) => x.id !== id))}
        onClearAll={() => setFilters([])}
        addFilter={{
          fields,
          onAdd: (chip) => setFilters((f) => [...f.filter((x) => x.id !== chip.id), chip]),
        }}
      />
      {shown.length ? (
        <div className={styles.card}>
          <div className={styles.tableScroll} style={{ "--table-min": "1440px" } as React.CSSProperties}>
            <SortableDataTable
              rows={shown}
              columns={columns}
              rowKey="short"
              caption={variant === "all" ? "All candidate tasks" : "Accepted tasks"}
              defaultSort={{ key: "short", direction: "asc" }}
              itemName={{ one: "task", other: "tasks" }}
            />
          </div>
        </div>
      ) : (
        <EmptyState
          title="No tasks match these filters"
          description="Remove a filter to see more tasks."
        />
      )}
    </div>
  );
}
