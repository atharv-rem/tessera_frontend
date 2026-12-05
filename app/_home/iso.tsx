/*
 * The isometric line-art kit the homepage's metric drawings share (the headline
 * cards and the evidence bento): a 2:1 projection, a block solid, and the stroke
 * and fill classes, so every drawing has one look and flips with the theme.
 * Colours come from .bento-box in globals.css: --b-ink, --b-fill, --b-soft.
 */
import type { CSSProperties } from "react";

export const C = Math.cos(Math.PI / 6);
export const S = 0.5;

/** A point on the isometric grid, x and y on the ground, z up. */
export const iso = (x: number, y: number, z = 0): [number, number] => [(x - y) * C, (x + y) * S - z];
export const pts = (list: [number, number][]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
/** Text lying on the ground, reading up and to the right. */
export const ground = (x: number, y: number) => `matrix(${C} ${-S} ${C} ${S} ${x} ${y})`;
/** A circle drawn on the ground, centred at a screen point. */
export const flat = (x: number, y: number) => `matrix(${C} ${S} ${-C} ${S} ${x} ${y})`;

/** Delay index for the entrance animation. */
export const at = (i: number) => ({ "--i": i }) as CSSProperties;

/* Shared stroke and fill classes. */
export const line = "fill-none stroke-neutral-300";
export const edge = "fill-white stroke-neutral-500";
export const accent = "fill-(--b-fill) stroke-(--b-ink)";
export const mono = "fill-neutral-500 font-mono text-[10px]";

/**
 * A box on the grid: x, y, z its near-bottom corner in world units, w along x,
 * d along y, h up. Its top takes `top` (white by default, or the accent).
 */
export function Block({
  x,
  y,
  z = 0,
  w,
  d,
  h,
  top = edge,
  className,
  style,
  tip,
}: {
  x: number;
  y: number;
  z?: number;
  w: number;
  d: number;
  h: number;
  top?: string;
  className?: string;
  style?: CSSProperties;
  /** What the block stands for, named when the pointer is on it (FigureProbe). */
  tip?: string;
}) {
  const p = (dx: number, dy: number, dz: number) => iso(x + dx, y + dy, z + dz);
  const faceTop = [p(0, 0, h), p(w, 0, h), p(w, d, h), p(0, d, h)];
  const left = [p(0, d, h), p(w, d, h), p(w, d, 0), p(0, d, 0)];
  const right = [p(w, 0, h), p(w, d, h), p(w, d, 0), p(w, 0, 0)];
  return (
    <g className={className} style={style} data-tip={tip}>
      <polygon points={pts(left)} className="fill-neutral-100 stroke-neutral-500" strokeWidth={0.8} strokeLinejoin="round" />
      <polygon points={pts(right)} className="fill-white stroke-neutral-500" strokeWidth={0.8} strokeLinejoin="round" />
      <polygon points={pts(faceTop)} className={top} strokeWidth={0.8} strokeLinejoin="round" />
    </g>
  );
}
