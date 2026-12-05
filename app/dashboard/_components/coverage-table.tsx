"use client";

import { CircleDotIcon, ClipboardListIcon, FileCodeIcon, FilterIcon, LinkIcon, TagIcon, TypeIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { EmptyState } from "@/components/arc/empty-state/empty-state";
import { FilterToolbar, type FilterChip, type FilterField } from "@/components/arc/filter-toolbar/filter-toolbar";
import { SortableDataTable, type DataColumn } from "@/components/arc/sortable-data-table/sortable-data-table";
import { StatusPill, TaskPill } from "./status-pill";
import styles from "../dashboard.module.css";
import { IntentLink } from "./intent-link";

export type PlanRow = {
  id: string;
  task: string;
  title: string;
  status: "accepted" | "rejected" | "not run";
  stoppedAt: string;
  module: string;
  axis: string;
  partner: string;
};

const STATUS_LABEL: Record<PlanRow["status"], string> = { accepted: "Accepted", rejected: "Rejected", "not run": "Not run" };

/** Each filter field reads one property; chips carry the option's label. */
const FILTERS: { id: string; label: string; pick: (r: PlanRow) => string }[] = [
  { id: "status", label: "Status", pick: (r) => STATUS_LABEL[r.status] },
  { id: "module", label: "Module", pick: (r) => r.module },
  { id: "axis", label: "Behaviour", pick: (r) => r.axis },
];

const nowrap = (v: unknown) => <span className={styles.nowrap}>{String(v)}</span>;

const COLUMNS: DataColumn<PlanRow>[] = [
  {
    key: "task",
    label: "Task",
    icon: <ClipboardListIcon />,
    sortable: true,
    width: 120,
    // Only plans that became a candidate have a page to open.
    render: (_, r) =>
      r.status === "not run" ? (
        <TaskPill id={r.task} />
      ) : (
        <IntentLink href={`/dashboard/tasks/${r.task}`} className={styles.pillLink}>
          <TaskPill id={r.task} />
        </IntentLink>
      ),
  },
  { key: "title", label: "Title", icon: <TypeIcon />, sortable: true, width: 260 },
  {
    key: "status",
    label: "Status",
    icon: <CircleDotIcon />,
    sortable: true,
    width: 140,
    render: (_, r) => (r.status === "not run" ? nowrap(STATUS_LABEL[r.status]) : <StatusPill status={r.status} />),
  },
  { key: "stoppedAt", label: "Failed at", icon: <FilterIcon />, sortable: true, width: 220 },
  { key: "module", label: "Module", icon: <FileCodeIcon />, sortable: true, width: 150, render: nowrap },
  { key: "axis", label: "Behaviour", icon: <TagIcon />, sortable: true, width: 250, render: nowrap },
  { key: "partner", label: "Also touches", icon: <LinkIcon />, sortable: true, width: 160, render: nowrap },
];

export function CoverageTable({ rows }: { rows: PlanRow[] }) {
  const [filters, setFilters] = useState<FilterChip[]>([]);
  const router = useRouter();

  const fields: FilterField[] = FILTERS.map((d) => ({
    id: d.id,
    label: d.label,
    options: [...new Set(rows.map(d.pick))].sort().map((value) => ({ value, label: value, hint: rows.filter((r) => d.pick(r) === value).length })),
  }));

  const shown = rows.filter((r) =>
    filters.every((f) => FILTERS.find((d) => d.id === f.id)?.pick(r) === f.value),
  );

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
        <div className={`${styles.tableBare} ${styles.freezeFirst} ${styles.freezeOnPhone}`} style={{ "--table-min": "1400px" } as React.CSSProperties}>
          <SortableDataTable
            rows={shown}
            columns={COLUMNS}
            rowKey="id"
            fold={false}
            // The task pill stays a real link for keyboards; this makes the rest of the row open it too.
            onRowOpen={(r, e) => {
              if (r.status === "not run") return;
              const href = `/dashboard/tasks/${r.task}`;
              if (e.metaKey || e.ctrlKey || e.shiftKey) window.open(href, "_blank", "noopener");
              else router.push(href);
            }}
            caption="Every task the pipeline planned, and what happened to it"
            defaultSort={{ key: "task", direction: "asc" }}
            itemName={{ one: "plan", other: "plans" }}
          />
        </div>
      ) : (
        <EmptyState title="No plans match these filters" description="Remove a filter to see more plans." />
      )}
    </div>
  );
}
