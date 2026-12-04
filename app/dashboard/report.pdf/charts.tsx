/** The dashboard's dithered bar and donut charts, drawn as vector squares. */
import { Path, Svg, Text, View } from "@react-pdf/renderer";
import { color } from "./theme";

// The same 4×4 ordered (Bayer) matrix as components/dither-kit/dither-paint.ts.
const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
].map((row) => row.map((v) => (v + 0.5) / 16));

const CELL = 1.6;
const LEVELS = 8;

/**
 * Fills every cell for which `density` returns 0–1. As on the dashboard, density
 * drives opacity. Cells of a similar opacity share one path, to keep the file small.
 */
function Dither({ width, height, fill, density }: { width: number; height: number; fill: string; density: (x: number, y: number) => number | null }) {
  const paths = Array.from({ length: LEVELS }, () => "");
  for (let row = 0; row * CELL < height; row++) {
    for (let col = 0; col * CELL < width; col++) {
      const d = density((col + 0.5) * CELL, (row + 0.5) * CELL);
      if (d === null) continue;
      const lit = d > BAYER[row & 3][col & 3];
      const alpha = Math.min(1, (0.3 + d * 0.7) * (lit ? 1 : 0.4));
      const level = Math.min(LEVELS - 1, Math.floor(alpha * LEVELS));
      paths[level] += `M${(col * CELL).toFixed(1)} ${(row * CELL).toFixed(1)}h${CELL}v${CELL}h-${CELL}z`;
    }
  }
  return paths.map((d, level) => (d ? <Path key={level} d={d} fill={fill} fillOpacity={(level + 1) / LEVELS} /> : null));
}

const label = { fontSize: 6.8, color: color.muted, textAlign: "center" as const };

export function Bars({ data, width, height }: { data: { label: string; value: number }[]; width: number; height: number }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const slot = width / data.length;
  const bar = Math.floor((slot * 0.68) / CELL) * CELL;
  return (
    <View style={{ width }}>
      <View style={{ flexDirection: "row", alignItems: "flex-end" }}>
        {data.map((d) => {
          const h = Math.max(CELL, Math.round(((d.value / max) * height) / CELL) * CELL);
          return (
            <View key={d.label} style={{ width: slot, alignItems: "center" }}>
              <Text style={{ fontFamily: "Geist Mono", fontSize: 7.5, marginBottom: 3 }}>{d.value}</Text>
              <Svg width={bar} height={h} viewBox={`0 0 ${bar} ${h}`}>
                <Dither width={bar} height={h} fill={color.blue} density={(_, y) => y / h} />
                <Path d={`M0 0h${bar}v1.2h-${bar}z`} fill={color.blue} />
              </Svg>
            </View>
          );
        })}
      </View>
      <View style={{ flexDirection: "row", borderTopWidth: 1, borderColor: color.border, paddingTop: 4 }}>
        {data.map((d) => (
          <Text key={d.label} style={[label, { width: slot }]}>{d.label}</Text>
        ))}
      </View>
    </View>
  );
}

/** Two slices, clockwise from the top, with the total in the middle. */
export function Donut({ part, total, totalLabel, size }: { part: number; total: number; totalLabel: string; size: number }) {
  const c = size / 2;
  const inner = c * 0.64;
  const share = total ? part / total : 0;
  const ring = (first: boolean) => (x: number, y: number) => {
    const r = Math.hypot(x - c, y - c);
    if (r < inner || r > c) return null;
    const turn = (Math.atan2(x - c, c - y) / (2 * Math.PI) + 1) % 1;
    return turn < share === first ? (r - inner) / (c - inner) : null;
  };
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Dither width={size} height={size} fill={color.blue} density={ring(true)} />
        <Dither width={size} height={size} fill={color.lightBlue} density={ring(false)} />
      </Svg>
      <View style={{ position: "absolute", top: 0, left: 0, width: size, height: size, alignItems: "center", justifyContent: "center" }}>
        <Text style={{ fontFamily: "Cal Sans", fontSize: 22, lineHeight: 1.1 }}>{total}</Text>
        <Text style={label}>{totalLabel}</Text>
      </View>
    </View>
  );
}
