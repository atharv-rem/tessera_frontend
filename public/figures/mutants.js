// Mutation score, 35 of 36: a specimen case. A 6 x 6 tray of compartments holds 35 pinned beetles; the near corner's
// compartment is empty, its pin bent and a dashed outline where the beetle was. That beetle (the hero, in the colour)
// is out on the rim, crawling away. Hover: it scuttles a step; click: it makes a run along the rim and comes back.
// World: x and y on the ground, z up; every pinned beetle faces the back of the case (screen up).
import { figure, ell } from './shared.js';

const UP = [0, 0, 1];
const ASSEMBLY = [
  { name: 'case',     parts: 'the case and its rim',            mountsOn: null,       from: UP },
  { name: 'grid',     parts: 'the compartment walls',           mountsOn: 'case',     from: UP },
  { name: 'beetles',  parts: 'the 35 pinned beetles',           mountsOn: 'grid',     from: UP },
  { name: 'empty',    parts: 'the bent pin and the outline',    mountsOn: 'grid',     from: UP },
  { name: 'escapee',  parts: 'the escaped beetle (the hero)',   mountsOn: 'case',     from: UP, hero: true },
];

const N = 6, CELL = 36, IN = (N * CELL) / 2, OUT = IN + 10, ZT = 22, SC = 1.4;   // SC: beetle scale           // inner half-width, outer half-width, rim top
const cx = (i) => -IN + CELL * (i + 0.5);
const EMPTY = [N - 1, N - 1];                                                   // the near corner
const HOME = [52, OUT - 5], FROM = [cx(N - 1), cx(N - 1)];                       // where the escapee rests; its old cell
const RELEASE = 900, IDLE = 2600;
const S2 = Math.SQRT1_2;

let run, clickAt = -Infinity;

// a beetle at (x, y) on height z, heading along unit (fx, fy): legs, then head, thorax and abdomen, far parts first
function beetle(K, x, y, z, fx, fy, tone, o = {}) {
  const { axes, solid, add, P } = K, sx = -fy, sy = fx;                         // side vector, to the left of the heading
  const at = (f, s, w = z) => [x + SC * (fx * f + sx * s), y + SC * (fy * f + sy * s), w];
  const legs = [[5, 3.5, 8, 8.5], [1, 4.5, 1, 10], [-3, 4.5, -7, 9.5]];
  if (tone === 'hi') add(null, legs.flatMap(([f0, s0, f1, s1]) => [-1, 1].map((k) => ({ pts: [P(...at(f0, k * s0, z + 1)), P(...at(f1, k * s1, z + 0.6))] }))), 'hi', o);   // legs on the runner only: 35 pairs read as noise
  const parts = [[8.2, ell(2.6 * SC, 2.8 * SC, 18), 2.2], [4.2, ell(2.4 * SC, 3.8 * SC, 20), 2.8], [-3, ell(6.6 * SC, 5 * SC, 26), 3.6]]
    .sort((a, b) => K.dot([fx * a[0], fy * a[0], 0], K.DV) - K.dot([fx * b[0], fy * b[0], 0], K.DV));
  let sil = [];
  for (const [f, ring, h] of parts) sil = sil.concat(solid(axes(at(f, 0), [fx, fy, 0], [sx, sy, 0]), [ring, null], 0, h, tone === 'hi' ? 'hi' : 'edge', 'mid', o));
  add(null, [{ pts: [P(...at(1.6, 0, z + 3.6)), P(...at(-9.4, 0, z + 3.4))] }], tone === 'hi' ? 'hi' : 'lo', o);   // the wing seam
  return K.hull(sil);
}

figure({
  id: 'mutants', ASSEMBLY, stack: { travel: 24, inRow: 14 },
  center: [0, 0, ZT], release: RELEASE, liveAt: IDLE,
  fitPoints: () => [[-OUT, -OUT, 0], [OUT, OUT, 0], [OUT, -OUT, 0], [-OUT, OUT, 0], [-OUT, -OUT, ZT + 6], [OUT, -OUT, ZT + 6], [-OUT, OUT, ZT + 6]],
  model(K) {
    const { solid, add, layer, box, rrect, FZ, ringAt, P, circ, axes } = K;
    layer('case');
    solid(FZ, box(-OUT, -OUT, OUT, OUT, 9, 2.2), 0, ZT);
    add(null, [{ pts: ringAt(FZ, rrect(-IN, -IN, IN, IN, 3), ZT), closed: true }], 'mid');
    layer('grid');
    for (let k = 1; k < N; k++) {
      const c = -IN + CELL * k;
      add(null, [{ pts: [P(c, -IN, ZT), P(c, IN, ZT)] }, { pts: [P(-IN, c, ZT), P(IN, c, ZT)] }], 'lo');
    }
    const cells = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) if (i !== EMPTY[0] || j !== EMPTY[1]) cells.push([i, j]);
    cells.sort((a, b) => a[0] + a[1] - b[0] - b[1]).forEach(([i, j], k) => {
      layer('beetles', { i: k });
      beetle(K, cx(i), cx(j) + 2, ZT, -S2, -S2, 'edge');
      add(ringAt(axes([cx(i) - 2, cx(j) + 0.6, ZT + 3.7]), circ(0.9, 10), 0), [], 'mid', { fillTone: 'mid' });   // the pin head
    });
    layer('empty');
    const [ex, ey] = [cx(EMPTY[0]), cx(EMPTY[1])];
    add(null, [{ pts: ringAt(axes([ex, ey + 1, ZT]), ell(9 * SC, 7 * SC, 32).map((q) => ({ ...q, u: q.u * S2 - q.v * S2, v: q.u * S2 + q.v * S2 })), 0), closed: true }], 'lo', { dash: true });
    add(null, [{ pts: [P(ex, ey, ZT), P(ex + 1, ey + 1, ZT + 5), P(ex + 5, ey + 3, ZT + 8)] }], 'mid');   // the bent pin
    add(ringAt(axes([ex + 5, ey + 3, ZT + 8]), circ(1, 10), 0), [], 'mid', { fillTone: 'mid' });

    layer('escapee', { bucket: 'bug' });
    const sil = beetle(K, HOME[0], HOME[1], ZT, -1, 0, 'hi');
    // a generous hit area round the rest spot and its hover step, so a scuttle never slips out from under the pointer
    K.hit('bug', K.hull(sil.concat(ringAt(axes([HOME[0] - 10, HOME[1], ZT]), circ(24, 24), 0))));
  },
  state(K) {
    run = run || K.spring(0);
    if (!K.live) {                                                               // the intro: out of its cell, over the rim
      const e = K.REDUCED ? 1 : K.inout(K.clamp((K.ht - RELEASE) / 1300));
      return { x: (FROM[0] - HOME[0]) * (1 - e), y: (FROM[1] - HOME[1]) * (1 - e) };
    }
    const e = K.t - clickAt;
    run.t = e >= 0 && e < 700 ? -70 : K.hover ? -16 : 0;
    K.step(run, K.dt);
    const pace = K.REDUCED ? 0 : -20 * (0.5 - 0.5 * Math.cos((2 * Math.PI * (K.t - IDLE)) / 5200));   // idle: it paces the rim
    return { x: Math.round((run.x + pace) * 100) / 100, y: 0 };
  },
  key: () => '',
  place: (K, bucket, st) => (bucket === 'bug' ? { off: [st.x, st.y, 0] } : {}),
  onReplay() { if (run) run.x = run.t = run.v = 0; clickAt = -Infinity; },
  HERO: { onClick(id, p, K) { clickAt = K.t; } },
});
