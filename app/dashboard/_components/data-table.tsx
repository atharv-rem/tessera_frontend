"use client";

import { SortableDataTable, type DataColumn } from "@/components/arc/sortable-data-table/sortable-data-table";
import { OpenAIIcon } from "@/components/openai-icon";
import styles from "../dashboard.module.css";

/**
 * Server pages can't pass render functions to a client table, so columns name
 * a format instead. Values stay raw, so numeric sorting still works.
 */
export type ColumnFormat = "int" | "usd" | "nowrap" | "model";

export type PlainColumn = {
  key: string;
  label: string;
  /** Shown beside the column title. */
  icon?: React.ReactNode;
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
    case "model":
      return function Model(v) {
        const name = String(v ?? "");
        return (
          <span className={styles.modelName}>
            {/* Only OpenAI's models get OpenAI's mark. */}
            {name.startsWith("gpt-") ? <OpenAIIcon /> : null}
            {name}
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
  bare = false,
  scrollOnPhone = false,
}: {
  rows: Record<string, unknown>[];
  columns: PlainColumn[];
  rowKey: string;
  caption: string;
  defaultSort?: { key: string; direction: "asc" | "desc" };
  /** Below this width the table scrolls sideways instead of squeezing its columns. */
  minWidth?: number;
  /** For a table that sits directly on the page, outside a card. */
  bare?: boolean;
  /** Phones scroll the table sideways, first column pinned, instead of folding its rows. */
  scrollOnPhone?: boolean;
}) {
  return (
    <div className={`${bare ? styles.tableBare : styles.tableScroll}${scrollOnPhone ? ` ${styles.freezeOnPhone}` : ""}`} style={minWidth ? ({ "--table-min": `${minWidth}px` } as React.CSSProperties) : undefined}>
      <SortableDataTable
        rows={rows}
        rowKey={rowKey}
        fold={!scrollOnPhone}
        caption={caption}
        defaultSort={defaultSort}
        columns={columns.map(({ format, ...c }) => ({ ...c, render: render(format) }))}
      />
    </div>
  );
}
