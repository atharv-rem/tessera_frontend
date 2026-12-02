"use client";

/* Dashboard charts, built on Bklit UI (bklit.com, MIT) from components/charts. */

import { useState } from "react";
import { Bar } from "@/components/charts/bar";
import { BarChart } from "@/components/charts/bar-chart";
import { BarXAxis } from "@/components/charts/bar-x-axis";
import { BarYAxis } from "@/components/charts/bar-y-axis";
import { Grid } from "@/components/charts/grid";
import { PieCenter } from "@/components/charts/pie-center";
import { PieChart } from "@/components/charts/pie-chart";
import { PieSlice } from "@/components/charts/pie-slice";
import { ChartTooltip } from "@/components/charts/tooltip";
import styles from "../dashboard.module.css";

type Datum = { label: string; value: number };

/**
 * One bar per category. `label` describes the chart for screen readers,
 * `valueName` names the number in the tooltip.
 */
export function CategoryBars({
  data,
  label,
  valueName,
  fill = "var(--foreground)",
  orientation = "vertical",
  aspectRatio,
}: {
  data: Datum[];
  label: string;
  valueName: string;
  fill?: string;
  orientation?: "vertical" | "horizontal";
  aspectRatio?: string;
}) {
  const horizontal = orientation === "horizontal";
  return (
    <figure className={`${styles.chart} ${horizontal ? styles.chartScroll : ""}`} aria-label={label}>
      <BarChart
        data={data}
        xDataKey="label"
        orientation={orientation}
        aspectRatio={aspectRatio ?? (horizontal ? "5 / 2" : "2 / 1")}
        // Bklit sizes the y-axis labels by the left margin.
        margin={horizontal ? { top: 4, right: 16, bottom: 4, left: 196 } : { top: 16, right: 8, bottom: 32, left: 8 }}
        barGap={horizontal ? 0.25 : 0.3}
      >
        <Grid horizontal={!horizontal} vertical={horizontal} />
        <Bar
          dataKey="value"
          fill={fill}
          lineCap={4}
          minBarHeight={2}
          showValue
          valueLabelFormatter={(v) => (v ? String(v) : "")}
          valueLabelPosition="top"
          valueLabelColor="var(--background)"
        />
        {horizontal ? <BarYAxis showAllLabels /> : <BarXAxis showAllLabels />}
        <ChartTooltip
          showDatePill={false}
          rows={(p) => [{ color: fill, label: valueName, value: Number(p.value) }]}
        />
      </BarChart>
      {/* The bars are drawn in SVG; this list carries the same numbers as text. */}
      <ul className={styles.srOnly}>
        {data.map((d) => (
          <li key={d.label}>
            {d.label}: {d.value}
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** A donut with the total (or the hovered slice) in the middle and a legend underneath. */
export function OutcomeDonut({
  data,
  label,
  totalLabel,
}: {
  data: (Datum & { color: string })[];
  label: string;
  totalLabel: string;
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const total = data.reduce((n, d) => n + d.value, 0);
  return (
    <figure className={styles.chart} aria-label={label}>
      <div className={styles.donut}>
        <PieChart data={data} innerRadius={70} padAngle={0.03} cornerRadius={6} hoveredIndex={hovered} onHoverChange={setHovered}>
          {data.map((d, i) => (
            <PieSlice key={d.label} index={i} color={d.color} hoverEffect="grow" />
          ))}
          <PieCenter defaultLabel={totalLabel} />
        </PieChart>
      </div>
      <ul className={styles.legend}>
        {data.map((d, i) => (
          <li
            key={d.label}
            onMouseEnter={() => setHovered(i)}
            onMouseLeave={() => setHovered(null)}
            data-faded={hovered !== null && hovered !== i ? "" : undefined}
          >
            <span className={styles.legendSwatch} style={{ background: d.color }} />
            <span>{d.label}</span>
            <span className={styles.legendValue}>
              {d.value} · {Math.round((d.value / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}
