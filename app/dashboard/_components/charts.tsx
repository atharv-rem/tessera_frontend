"use client";

/* Dashboard charts, built on Bklit UI (bklit.com, MIT) from components/charts. */

import { Bar } from "@/components/charts/bar";
import { BarChart } from "@/components/charts/bar-chart";
import { BarXAxis } from "@/components/charts/bar-x-axis";
import { Grid } from "@/components/charts/grid";
import { ChartTooltip } from "@/components/charts/tooltip";
import styles from "../dashboard.module.css";

export type Series = { key: string; label: string; fill: string };

/**
 * Bars coloured by category. Bklit has one fill per <Bar>, so each category is
 * its own stacked series and every datum has a value in exactly one of them.
 * `details` adds rows of plain text from the datum to the tooltip.
 */
export function SeriesBars({
  data,
  series,
  label,
  unit = "",
  details = [],
  showValues = false,
  scroll = false,
  aspectRatio = "5 / 2",
}: {
  data: ({ label: string } & Record<string, string | number>)[];
  series: Series[];
  label: string;
  unit?: string;
  details?: { key: string; label: string }[];
  showValues?: boolean;
  scroll?: boolean;
  aspectRatio?: string;
}) {
  const fmt = (v: number) => `${Number.isInteger(v) ? v : v.toFixed(1)}${unit}`;
  return (
    <figure className={`${styles.chart} ${scroll ? styles.chartScroll : ""}`} aria-label={label}>
      <BarChart
        data={data}
        xDataKey="label"
        stacked
        aspectRatio={aspectRatio}
        margin={{ top: 20, right: 8, bottom: 32, left: 8 }}
        barGap={0.3}
      >
        <Grid horizontal />
        {series.map((s) => (
          <Bar
            key={s.key}
            dataKey={s.key}
            fill={s.fill}
            lineCap={4}
            minBarHeight={0}
            showValue={showValues}
            valueLabelFormatter={(v) => (v ? fmt(Number(v)) : "")}
            valueLabelPosition="top"
            valueLabelColor="var(--background)"
          />
        ))}
        <BarXAxis showAllLabels={data.length <= 12} />
        <ChartTooltip
          showDatePill={false}
          rows={(p) => [
            ...series
              .filter((s) => Number(p[s.key]))
              .map((s) => ({ color: s.fill, label: s.label, value: fmt(Number(p[s.key])) })),
            ...details.map((d) => ({ color: "transparent", label: d.label, value: String(p[d.key] ?? "") })),
          ]}
        />
      </BarChart>
      <ul className={styles.legend} style={{ display: "flex", flexWrap: "wrap", gap: "6px 16px" }}>
        {series.map((s) => (
          <li key={s.key}>
            <span className={styles.legendSwatch} style={{ background: s.fill }} />
            <span>{s.label}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
