"use client";

/* The Run timeline's two tables, laid out like the Candidates table. */

import {
  ArrowDownToLineIcon,
  ArrowUpFromLineIcon,
  CircleDollarSignIcon,
  CircleDotIcon,
  ClipboardListIcon,
  CoinsIcon,
  CpuIcon,
  DatabaseIcon,
  FilterIcon,
  FingerprintIcon,
  ListOrderedIcon,
  TimerIcon,
  WrenchIcon,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { EmptyState } from "@/components/arc/empty-state/empty-state";
import { FilterToolbar, type FilterChip, type FilterField } from "@/components/arc/filter-toolbar/filter-toolbar";
import { SortableDataTable, type DataColumn } from "@/components/arc/sortable-data-table/sortable-data-table";
import { StatusPill, TaskPill } from "./status-pill";
import styles from "../dashboard.module.css";

export type TaskTimeRow = {
  order: number;
  task: string;
  status: "accepted" | "rejected";
  stoppedAt: string;
  wallTimeS: number;
  repairs: number;
  tokens: number;
  costUsd: number;
};

export type CallRow = {
  order: number;
  model: string;
  durationS: number;
  inputTokens: number;
  outputTokens: number;
  costUsd: number;
  cache: "Yes" | "No";
  promptHash: string;
};

const int = new Intl.NumberFormat("en-US");
const count = (v: unknown) => int.format(Number(v));
const usd = (v: unknown) => `$${Number(v).toFixed(4)}`;
const nowrap = (v: unknown) => <span className={styles.nowrap}>{String(v)}</span>;

const TASK_COLUMNS: DataColumn<TaskTimeRow>[] = [
  { key: "order", label: "Order", icon: <ListOrderedIcon />, numeric: false, sortable: true, width: 120 },
  {
    key: "task",
    label: "Task",
    icon: <ClipboardListIcon />,
    sortable: true,
    width: 120,
    render: (_, r) => (
      <Link href={`/dashboard/tasks/${r.task}`} className={styles.pillLink}>
        <TaskPill id={r.task} />
      </Link>
    ),
  },
  { key: "status", label: "Status", icon: <CircleDotIcon />, sortable: true, width: 140, render: (_, r) => <StatusPill status={r.status} /> },
  { key: "stoppedAt", label: "First failing gate", icon: <FilterIcon />, sortable: true, width: 220 },
  { key: "wallTimeS", label: "Wall time (s)", icon: <TimerIcon />, numeric: false, sortable: true, width: 170 },
  { key: "repairs", label: "Repairs", icon: <WrenchIcon />, numeric: false, sortable: true, width: 130 },
  { key: "tokens", label: "Tokens", icon: <CoinsIcon />, numeric: false, sortable: true, width: 130, render: count },
  { key: "costUsd", label: "Est. cost", icon: <CircleDollarSignIcon />, numeric: false, sortable: true, width: 140, render: usd },
];

const CALL_COLUMNS: DataColumn<CallRow>[] = [
  { key: "order", label: "Order", icon: <ListOrderedIcon />, numeric: false, sortable: true, width: 120 },
  { key: "model", label: "Model", icon: <CpuIcon />, sortable: true, width: 220, render: nowrap },
  { key: "durationS", label: "Duration (s)", icon: <TimerIcon />, numeric: false, sortable: true, width: 170 },
  { key: "inputTokens", label: "Input tokens", icon: <ArrowDownToLineIcon />, numeric: false, sortable: true, width: 170, render: count },
  { key: "outputTokens", label: "Output tokens", icon: <ArrowUpFromLineIcon />, numeric: false, sortable: true, width: 180, render: count },
  { key: "costUsd", label: "Cost", icon: <CircleDollarSignIcon />, numeric: false, sortable: true, width: 120, render: usd },
  { key: "cache", label: "Cache hit", icon: <DatabaseIcon />, sortable: true, width: 140 },
  { key: "promptHash", label: "Prompt hash", icon: <FingerprintIcon />, width: 200, render: nowrap },
];

/** Each filter field reads one property; chips carry the option's label. */
type Filter<T> = { id: string; label: string; pick: (r: T) => string };

const TASK_FILTERS: Filter<TaskTimeRow>[] = [
  { id: "status", label: "Status", pick: (r) => (r.status === "accepted" ? "Accepted" : "Rejected") },
  { id: "gate", label: "First failing gate", pick: (r) => r.stoppedAt },
];

const CALL_FILTERS: Filter<CallRow>[] = [
  { id: "model", label: "Model", pick: (r) => r.model },
  { id: "cache", label: "Cache hit", pick: (r) => r.cache },
];

function FilteredTable<T extends Record<string, unknown>>({
  rows,
  columns,
  filterDefs,
  rowKey,
  caption,
  itemName,
  minWidth,
}: {
  rows: T[];
  columns: DataColumn<T>[];
  filterDefs: Filter<T>[];
  rowKey: keyof T & string;
  caption: string;
  itemName: { one: string; other: string };
  minWidth: number;
}) {
  const [filters, setFilters] = useState<FilterChip[]>([]);

  const fields: FilterField[] = filterDefs.map((d) => ({
    id: d.id,
    label: d.label,
    options: [...new Set(rows.map(d.pick))].sort().map((value) => ({ value, label: value, hint: rows.filter((r) => d.pick(r) === value).length })),
  }));

  const shown = rows.filter((r) => filters.every((f) => filterDefs.find((d) => d.id === f.id)?.pick(r) === f.value));

  return (
    <div className={styles.stack}>
      <div className={styles.filterBar} data-empty={filters.length ? undefined : ""}>
        <FilterToolbar
          filters={filters}
          onRemove={(id) => setFilters((f) => f.filter((x) => x.id !== id))}
          onClearAll={() => setFilters([])}
          alwaysShowClear
          addFilter={{ fields, onAdd: (chip) => setFilters((f) => [...f.filter((x) => x.id !== chip.id), chip]) }}
        />
      </div>
      {shown.length ? (
        // The table draws its own border, so it sits on the page without a card around it.
        <div className={`${styles.tableBare} ${styles.freezeFirst}`} style={{ "--table-min": `${minWidth}px` } as React.CSSProperties}>
          <SortableDataTable
            rows={shown}
            columns={columns}
            rowKey={rowKey}
            caption={caption}
            defaultSort={{ key: "order", direction: "asc" }}
            itemName={itemName}
          />
        </div>
      ) : (
        <EmptyState title={`No ${itemName.other} match these filters`} description={`Remove a filter to see more ${itemName.other}.`} />
      )}
    </div>
  );
}

export function TaskTimeTable({ rows }: { rows: TaskTimeRow[] }) {
  return (
    <FilteredTable
      rows={rows}
      columns={TASK_COLUMNS}
      filterDefs={TASK_FILTERS}
      rowKey="task"
      caption="Each candidate's time, tokens and cost, in run order"
      itemName={{ one: "task", other: "tasks" }}
      minWidth={1170}
    />
  );
}

export function CallTable({ rows }: { rows: CallRow[] }) {
  return (
    <FilteredTable
      rows={rows}
      columns={CALL_COLUMNS}
      filterDefs={CALL_FILTERS}
      rowKey="order"
      caption="Every model call in the ledger, in order"
      itemName={{ one: "call", other: "calls" }}
      minWidth={1320}
    />
  );
}
