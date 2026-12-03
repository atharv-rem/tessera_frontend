"use client";

/* Overview, Gates, Variety, Run timeline and Mutation explorer charts, built on Dither Kit (tripwire.sh/dither-kit) from components/dither-kit. */

import { BarChart } from "@/components/dither-kit/bar-chart";
import { Bar } from "@/components/dither-kit/bar";
import { PieChart } from "@/components/dither-kit/pie-chart";
import { Pie } from "@/components/dither-kit/pie";
import { XAxis } from "@/components/dither-kit/x-axis";
import { YAxis } from "@/components/dither-kit/y-axis";
import { Grid } from "@/components/dither-kit/grid";
import { Tooltip } from "@/components/dither-kit/tooltip";
import { PALETTE, rgb, type DitherColor } from "@/components/dither-kit/palette";
import { backingSize, paintColumn } from "@/components/dither-kit/dither-paint";
import { useChartPart } from "@/components/dither-kit/chart-context";
import { useEffect, useRef } from "react";
import styles from "../dashboard.module.css";

/** `tick` is a shorter axis label; the tooltip and screen readers get `label`. */
type Datum = { label: string; value: number; tick?: string };

/** One dithered bar per category. */
export function DitherBars({
  data,
  label,
  valueName,
  color = "blue",
  scroll = false,
}: {
  data: Datum[];
  label: string;
  valueName: string;
  color?: DitherColor;
  /** For many categories: keep a minimum width and scroll sideways on narrow screens. */
  scroll?: boolean;
}) {
  const rows = data.map((d) => ({ ...d, tick: d.tick ?? d.label }));
  // Counts are whole numbers, so never ask for more y ticks than the largest value.
  const yTicks = Math.min(4, Math.max(1, ...data.map((d) => d.value)));
  return (
    <figure className={`${styles.chart} ${scroll ? styles.chartScroll : ""}`} aria-label={label}>
      {/* The chart measures its container, so the container needs a height. */}
      <div className={styles.ditherBars}>
        <BarChart data={rows} config={{ value: { label: valueName, color } }} margins={{ left: 28, bottom: 28 }}>
          <Grid />
          <XAxis dataKey="tick" maxTicks={rows.length} />
          <YAxis tickCount={yTicks} />
          <Tooltip labelKey="label" />
          <Bar dataKey="value" variant="gradient" />
        </BarChart>
      </div>
      {/* The bars are painted on a canvas; this list carries the same numbers as text. */}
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

const oneDecimal = (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1));

/** Each bar's total, written above it. */
function BarTotals({ keys, unit }: { keys: string[]; unit: string }) {
  const ctx = useChartPart("BarTotals", "bar");
  if (!ctx.ready) return null;
  return (
    <g className="font-mono text-[10px] text-muted-foreground">
      {ctx.data.map((row, i) => {
        const total = keys.reduce((n, k) => n + Number(row[k] ?? 0), 0);
        return (
          <text key={i} x={ctx.xCenter(i)} y={ctx.y(total) - 6} textAnchor="middle" fill="currentColor">
            {oneDecimal(total)}
            {unit}
          </text>
        );
      })}
    </g>
  );
}

/**
 * Dithered bars coloured by category: each category is its own stacked series,
 * and every datum has a value in exactly one of them.
 */
export function DitherSeriesBars({
  data,
  series,
  label,
  unit = "",
  details = [],
  showValues = false,
}: {
  data: ({ label: string } & Record<string, string | number>)[];
  series: { key: string; label: string; color: DitherColor }[];
  label: string;
  unit?: string;
  details?: { key: string; label: string }[];
  showValues?: boolean;
}) {
  const keys = series.map((s) => s.key);
  return (
    <figure className={`${styles.chart} ${styles.chartScroll}`} aria-label={label}>
      <div className={styles.ditherBars}>
        <BarChart
          data={data}
          config={Object.fromEntries(series.map((s) => [s.key, { label: s.label, color: s.color }]))}
          stackType="stacked"
          margins={{ top: 20, left: 32, bottom: 28 }}
        >
          <Grid />
          <XAxis dataKey="label" maxTicks={Math.min(data.length, 24)} />
          <YAxis />
          <Tooltip labelKey="label" hideZero details={details} valueFormatter={(v) => `${oneDecimal(v)}${unit}`} />
          {keys.map((k) => (
            <Bar key={k} dataKey={k} variant="gradient" />
          ))}
          {showValues && <BarTotals keys={keys} unit={unit} />}
        </BarChart>
      </div>
      <ul className={styles.legend} style={{ display: "flex", flexWrap: "wrap", gap: "6px 16px" }}>
        {series.map((s) => (
          <li key={s.key}>
            <span className={styles.legendSwatch} style={{ background: rgb(PALETTE[s.color].fill) }} />
            <span>{s.label}</span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

/** A dithered donut with the total in the middle and a legend underneath. */
export function DitherDonut({
  data,
  label,
  totalLabel,
}: {
  data: (Datum & { key: string; color: DitherColor })[];
  label: string;
  totalLabel: string;
}) {
  const total = data.reduce((n, d) => n + d.value, 0);
  const config = Object.fromEntries(data.map((d) => [d.key, { label: d.label, color: d.color }]));
  return (
    <figure className={styles.chart} aria-label={label}>
      <div className={styles.ditherDonut}>
        <PieChart data={data} config={config} dataKey="value" nameKey="key" innerRadius={0.6}>
          <Tooltip />
          <Pie variant="gradient" />
        </PieChart>
        {/* Dither Kit leaves the middle empty; the total sits over it. */}
        <div className={styles.donutCenter} aria-hidden>
          <span className={styles.donutTotal}>{total}</span>
          <span className={styles.donutLabel}>{totalLabel}</span>
        </div>
      </div>
      <ul className={styles.legend}>
        {data.map((d) => (
          <li key={d.key}>
            <span className={styles.legendSwatch} style={{ background: rgb(PALETTE[d.color].fill) }} />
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

const CELL_MIN_WIDTH = 56;

/** One matrix or mutant square's fill, painted with Dither Kit's gradient dither. */
export function DitherFill({ color, dim }: { color: DitherColor; dim: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    // Cells stretch with the widget, so repaint at the measured width to keep the dither pixels square.
    const paint = () => {
      const { cols, rows } = backingSize(canvas.clientWidth, canvas.clientHeight);
      canvas.width = cols;
      canvas.height = rows;
      for (let x = 0; x < cols; x++) {
        paintColumn(context, x, 0, rows, PALETTE[color], { variant: "gradient", intensity: 0, dim, stacked: false });
      }
    };
    const observer = new ResizeObserver(paint);
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [color, dim]);
  return <canvas ref={ref} className={styles.matrixFill} aria-hidden="true" />;
}

/** Whether each task's tests (rows) pass with each task's solution (columns). Dither Kit has no grid chart, so the cells use its painter. */
export function DitherMatrix({
  tasks,
  label,
}: {
  tasks: { short: string; passes: boolean[] }[];
  label: string;
}) {
  return (
    <div className={styles.matrix} style={{ gridTemplateColumns: `auto repeat(${tasks.length}, minmax(${CELL_MIN_WIDTH}px, 1fr))` }} role="table" aria-label={label}>
      <div role="row" style={{ display: "contents" }}>
        <div role="columnheader" />
        {tasks.map((t) => (
          <div key={t.short} role="columnheader" className={styles.matrixHead}>
            {t.short.replace("task_", "")}
          </div>
        ))}
      </div>
      {tasks.map((row) => (
        <div key={row.short} role="row" style={{ display: "contents" }}>
          <div role="rowheader" className={`${styles.matrixHead} ${styles.matrixRowHead}`}>
            {row.short}
          </div>
          {tasks.map((col, i) => {
            const passes = row.passes[i];
            return (
              <div
                key={col.short}
                role="cell"
                className={`${styles.matrixCell} ${passes ? styles.matrixSame : ""}`}
                title={`${row.short} tests with ${col.short} solution: ${passes ? "pass" : "fail"}`}
              >
                <DitherFill color={passes ? "blue" : "grey"} dim={passes ? 1 : 0.1} />
                <span>{passes ? "pass" : "fail"}</span>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
