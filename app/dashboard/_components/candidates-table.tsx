"use client";

import {
  BugIcon,
  CircleDotIcon,
  ClipboardListIcon,
  EyeOffIcon,
  FileCodeIcon,
  FilesIcon,
  FilterIcon,
  FlaskConicalIcon,
  ShapesIcon,
  ShieldCheckIcon,
  TagIcon,
  TypeIcon,
  WrenchIcon,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/arc/empty-state/empty-state";
import {
  FilterToolbar,
  type FilterChip,
  type FilterField,
} from "@/components/arc/filter-toolbar/filter-toolbar";
import {
  SortableDataTable,
  type DataColumn,
} from "@/components/arc/sortable-data-table/sortable-data-table";
import { StatusPill, TaskPill } from "./status-pill";
import styles from "../dashboard.module.css";
import { IntentLink } from "./intent-link";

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
  const router = useRouter();

  // Each filter field reads one property; chips carry the option's label.
  const defs = useMemo(() => {
    const status = (v: string) => (v === "accepted" ? "Accepted" : "Rejected");
    const all = [
      {
        id: "status",
        label: "Status",
        pick: (r: CandidateRow) => r.status,
        show: status,
      },
      {
        id: "module",
        label: "Module",
        pick: (r: CandidateRow) => r.module,
        show: shortModule,
      },
      {
        id: "axis",
        label: "Behaviour",
        pick: (r: CandidateRow) => r.axis,
        show: (v: string) => v,
      },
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
    [defs, rows],
  );

  const shown = rows.filter((r) =>
    filters.every((f) => {
      const d = defs.find((x) => x.id === f.id);
      return !d || d.show(d.pick(r)) === f.value;
    }),
  );

  const columns: DataColumn<CandidateRow>[] = [
    {
      key: "short",
      label: "Task",
      icon: <ClipboardListIcon />,
      sortable: true,
      width: 120,
      render: (_, r) => (
        <IntentLink href={`/dashboard/tasks/${r.short}`} className={styles.pillLink}>
          <TaskPill id={r.short} />
        </IntentLink>
      ),
    },
    {
      key: "title",
      label: "Title",
      icon: <TypeIcon />,
      sortable: true,
      width: 260,
    },
    // The columns that answer "did it pass, and why not" come first, so they're on screen without scrolling.
    ...(variant === "all"
      ? ([
          {
            key: "status",
            label: "Status",
            icon: <CircleDotIcon />,
            sortable: true,
            width: 140,
            render: (_, r) => <StatusPill status={r.status} />,
          },
          {
            key: "stoppedAt",
            label: "Failed at",
            icon: <FilterIcon />,
            sortable: true,
            width: 220,
          },
        ] satisfies DataColumn<CandidateRow>[])
      : ([
          {
            key: "mutants",
            label: "Bugs caught",
            icon: <BugIcon />,
            numeric: false,
            width: 180,
          },
          {
            key: "f2p",
            label: "Feature tests passed",
            icon: <FlaskConicalIcon />,
            numeric: false,
            width: 160,
          },
          {
            key: "harbor",
            label: "Harbor: empty / correct",
            icon: <ShieldCheckIcon />,
            width: 160,
            render: (v) => <span className={styles.nowrap}>{String(v)}</span>,
          },
          {
            key: "g7",
            label: "Blind solve",
            icon: <EyeOffIcon />,
            width: 200,
            render: (v) => <span className={styles.nowrap}>{String(v)}</span>,
          },
        ] satisfies DataColumn<CandidateRow>[])),
    {
      key: "module",
      label: "Module",
      icon: <FileCodeIcon />,
      sortable: true,
      width: 140,
      render: (v) => (
        <span className={styles.nowrap}>{shortModule(String(v))}</span>
      ),
    },
    {
      key: "axis",
      label: "Behaviour",
      icon: <TagIcon />,
      sortable: true,
      width: 230,
      render: (v) => <span className={styles.nowrap}>{String(v)}</span>,
    },
    ...(variant === "all"
      ? ([
          {
            key: "shape",
            label: "Task shape",
            icon: <ShapesIcon />,
            sortable: true,
            width: 200,
            render: (v) => <span className={styles.nowrap}>{String(v)}</span>,
          },
          {
            key: "files",
            label: "Files changed",
            icon: <FilesIcon />,
            sortable: true,
            numeric: true,
            width: 170,
            render: (v, r) => <span title={r.filesList}>{String(v)}</span>,
          },
        ] satisfies DataColumn<CandidateRow>[])
      : []),
    {
      key: "repairs",
      label: "Repairs",
      icon: <WrenchIcon />,
      sortable: true,
      numeric: variant === "all",
      width: 130,
    },
  ];

  return (
    <div className={styles.stack}>
      <div
        className={styles.filterBar}
        data-empty={filters.length ? undefined : ""}
      >
        <FilterToolbar
          filters={filters}
          onRemove={(id) => setFilters((f) => f.filter((x) => x.id !== id))}
          onClearAll={() => setFilters([])}
          alwaysShowClear
          addFilter={{
            fields,
            onAdd: (chip) =>
              setFilters((f) => [...f.filter((x) => x.id !== chip.id), chip]),
          }}
        />
      </div>
      {shown.length ? (
        // The table draws its own border, so it sits on the page without a card around it.
        <div
          className={`${styles.tableBare} ${styles.freezeFirst} ${styles.freezeOnPhone}`}
          style={
            {
              "--table-min": variant === "all" ? "1610px" : "1580px",
            } as React.CSSProperties
          }
        >
          <SortableDataTable
            rows={shown}
            columns={columns}
            rowKey="short"
            fold={false}
            // The task pill stays a real link for keyboards; this makes the rest of the row open it too.
            onRowOpen={(r, e) => {
              const href = `/dashboard/tasks/${r.short}`;
              if (e.metaKey || e.ctrlKey || e.shiftKey) window.open(href, "_blank", "noopener");
              else router.push(href);
            }}
            caption={
              variant === "all" ? "All candidate tasks" : "Accepted tasks"
            }
            defaultSort={{ key: "short", direction: "asc" }}
            itemName={{ one: "task", other: "tasks" }}
          />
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
