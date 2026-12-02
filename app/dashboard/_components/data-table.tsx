"use client";

import { Badge } from "@/components/arc/badge/badge";
import { SortableDataTable, type DataColumn } from "@/components/arc/sortable-data-table/sortable-data-table";
import styles from "../dashboard.module.css";

/**
 * Server pages can't pass render functions to a client table, so columns name
 * a format instead. Values stay raw, so numeric sorting still works.
 */
export type ColumnFormat = "int" | "usd" | "nowrap" | "outcome";

export type PlainColumn = {
  key: string;
  label: string;
  sortable?: boolean;
  numeric?: boolean;
  width?: number;
  format?: ColumnFormat;
};

const int = new Intl.NumberFormat("en-US");

function render(format: ColumnFormat | undefined): DataColumn<Record<string, unknown>>["render"] {
  switch (format) {
    case "int":
      return (v) => (typeof v === "number" ? int.format(v) : String(v ?? ""));
    case "usd":
      return (v) => (typeof v === "number" ? `$${v.toFixed(4)}` : String(v ?? ""));
    case "nowrap":
      return function NoWrap(v) {
        return <span className={styles.nowrap}>{String(v ?? "")}</span>;
      };
    case "outcome":
      return function Outcome(v) {
        const s = String(v ?? "");
        return s === "Accepted" ? (
          <Badge tone="success" dot>
            Accepted
          </Badge>
        ) : (
          <span className={styles.outcome}>
            <Badge tone="danger" dot>
              Rejected
            </Badge>
            <span>{s.replace(/^Rejected at /, "")}</span>
          </span>
        );
      };
    default:
      return undefined;
  }
}

export function DataTable({
  rows,
  columns,
  rowKey,
  caption,
  defaultSort,
  minWidth,
}: {
  rows: Record<string, unknown>[];
  columns: PlainColumn[];
  rowKey: string;
  caption: string;
  defaultSort?: { key: string; direction: "asc" | "desc" };
  /** Below this width the table scrolls sideways instead of squeezing its columns. */
  minWidth?: number;
}) {
  return (
    <div className={styles.tableScroll} style={minWidth ? ({ "--table-min": `${minWidth}px` } as React.CSSProperties) : undefined}>
      <SortableDataTable
        rows={rows}
        rowKey={rowKey}
        caption={caption}
        defaultSort={defaultSort}
        columns={columns.map(({ format, ...c }) => ({ ...c, render: render(format) }))}
      />
    </div>
  );
}
