// Solved blind, 5 of 5: five padlocks in a row. Four stand open already. The front one has a key folded from a sheet
// of paper in its keyhole (the hero, in the colour, with lines of text and a dog-eared corner): it turns once and the
// shackle pops, first try. Hover: the key nudges in the lock. Click: the shackle snaps shut, the key turns again and
// it opens.
// World: x along the row (screen right and down), y through each lock's front face (+y faces the viewer's left), z up.
import { figure, tube } from './shared.js';

const UP = [0, 0, 1];
const ASSEMBLY = [
  { name: 'row',     parts: 'the four open padlocks behind',   mountsOn: null,   from: UP },
  { name: 'shackle', parts: 'the front lock\'s shackle',       mountsOn: 'body', from: UP },
  { name: 'body',    parts: 'the front lock\'s body',          mountsOn: null,   from: UP },
  { name: 'key',     parts: 'the paper key (the hero)',        mountsOn: 'body', from: [0, 1, 0], hero: true },
];

const BW = 24, BT = 11, BH = 44, SR = 15, ST = 3.6, SZ = BH + 16;   // body half-width, half-thickness, height; shackle radius, tube, arc centre
const ROW = [-232, -164, -96, -28], FRONT = 52, KZ = 18;              // the open locks; the front lock; key height
const RELEASE = 900, IDLE = 3000;

let turn, pop, clickAt = -Infinity;

// the shackle's centre line, for a lock at x, popped by p (0 shut, 1 open): it lifts, then swings back about its long leg
function shacklePath(x, p) {
  const lift = 13 * Math.min(1, p * 2), th = (70 * Math.max(0, (p - 0.4) / 0.6)) * Math.PI / 180;
  const ox = x - SR, d = [Math.cos(th), -Math.sin(th)];
  const at = (a, z) => [ox + a * d[0], a * d[1], z + lift];
  const pts = [at(0, BH - 14)];
  for (let k = 0; k <= 12; k++) { const a = Math.PI - (Math.PI * k) / 12; pts.push(at(SR + SR * Math.cos(a), SZ + SR * Math.sin(a))); }
  pts.push(at(2 * SR, BH - 4));
  pts.splice(1, 0, at(0, SZ));
  pts.splice(pts.length - 1, 0, at(2 * SR, SZ));
  return pts;
}

function lock(K, x, p, keyed) {
  const { axes, solid, add, rrect, P } = K;
  const path = shacklePath(x, p), sil = tube(K, path, ST);
  add(sil, [{ pts: sil, closed: true }], 'edge');                               // the shackle first: the body hides its legs
  const F = axes([x, -BT, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0]);                  // the body: its front outline, pushed through along +y
  const body = solid(F, [rrect(-BW, 0, BW, BH, 9), rrect(-BW + 2.2, 2.2, BW - 2.2, BH - 2.2, 6.8)], 0, 2 * BT);
  if (!keyed) {                                                                  // the keyhole on the front face
    const y = BT + 0.1;
    add(null, [{ pts: Array.from({ length: 17 }, (_, k) => { const a = (2 * Math.PI * k) / 16; return P(x + 3 * Math.cos(a), y, KZ + 6 + 3 * Math.sin(a)); }) },
      { pts: [P(x - 1.2, y, KZ + 3.4), P(x - 1.6, y, KZ - 4), P(x + 1.6, y, KZ - 4), P(x + 1.2, y, KZ + 3.4)] }], 'lo');
  }
  return body;
}

figure({
  id: 'blind', ASSEMBLY, stack: { travel: 24, inRow: 110 },
  center: [-90, 0, 30], release: RELEASE, liveAt: IDLE,
  fitPoints: () => [[ROW[0] - BW - 2, -40, 0], [ROW[0] - BW, BT, 0], [FRONT + BW, BT, 0], [FRONT + BW, BT + 40, 0], [FRONT - 18, BT + 42, 0],
    [ROW[0] - SR, -40, SZ + SR + 18], [FRONT + 2 * SR, 0, SZ + SR + 18], [FRONT, BT + 40, KZ + 16], [ROW[0] - SR, 0, SZ + SR + 18]],
  model(K, st) {
    const { solid, add, layer, rrect, axes, P } = K;
    ROW.forEach((x, i) => { layer('row', { i }); lock(K, x, 1, false); });

    layer('shackle'); const path = shacklePath(FRONT, st.p), sil = tube(K, path, ST);
    add(sil, [{ pts: sil, closed: true }], 'edge');
    layer('body');
    const F = axes([FRONT, -BT, 0], [1, 0, 0], [0, 0, 1], [0, 1, 0]);
    solid(F, [rrect(-BW, 0, BW, BH, 9), rrect(-BW + 2.2, 2.2, BW - 2.2, BH - 2.2, 6.8)], 0, 2 * BT);
    add(null, [{ pts: Array.from({ length: 25 }, (_, k) => { const a = (2 * Math.PI * k) / 24; return P(FRONT + 5 * Math.cos(a), BT + 0.1, KZ + 5 * Math.sin(a)); }) }], 'lo');   // the keyhole's escutcheon

    // the paper key: blade, then a folded sheet as its bow; it turns about y, the axis it went in along
    layer('key');
    const t = (st.k * Math.PI) / 180, Dv = [Math.sin(t), 0, Math.cos(t)], Nv = [Math.cos(t), 0, -Math.sin(t)];
    const Kf = axes([FRONT, BT, KZ], [0, 1, 0], Dv, Nv), face = K.dot(Nv, K.DV) >= 0 ? 0.8 : -0.8;
    solid(Kf, [rrect(0, -2.6, 12, 2.6, 1.2), null], -0.8, 0.8, 'hi', 'hi');
    const bow = solid(Kf, [rrect(10, -14, 38, 14, 2.4), null], -0.8, 0.8, 'hi', 'hi');
    const on = (u, v) => P(...K.at3(Kf, u, v, face));
    add(null, [8, 3, -2, -7].map((v, i) => ({ pts: [on(14, v), on(i === 3 ? 26 : 33, v)] })).concat(
      [{ pts: [on(31, 14), on(38, 7)] }]), 'hi');                                  // lines of text, and the folded corner
    K.hit('key', K.hull(bow.concat(ringAt3(K, FRONT, KZ))));
  },
  state(K) {
    turn = turn || K.spring(0); pop = pop || K.spring(0);
    const r = (x) => Math.round(x * 100) / 100;
    if (!K.live) {                                                               // the intro: one turn, then the shackle pops
      if (K.REDUCED) return { k: 90, p: 1 };
      const e = K.ht - RELEASE;
      return { k: r(90 * K.tween(K.clamp(e / 700))), p: r(Math.max(0, K.springAt(0, 1, e - 650))) };
    }
    if (clickAt === -Infinity) clickAt = K.t - 1000;                            // the first live frame starts the idle clock
    if (!K.REDUCED && !K.hover && K.t - clickAt > 5200) clickAt = K.t;           // idle: it opens again every 5.2 s
    const e = K.t - clickAt;
    if (e >= 0 && e < 420) { turn.t = 0; pop.t = 0; }                           // a click: shut, key back
    else { turn.t = K.hover ? 104 : 90; pop.t = turn.x > 80 ? 1 : 0; }
    K.step(turn, K.dt); K.step(pop, K.dt);
    // c: the cycle's start, so a new cycle wakes the kernel's sleeping loop (asleep, it reads state with dt 0)
    return { k: r(turn.x), p: r(Math.max(0, Math.min(1.08, pop.x))), c: clickAt };
  },
  onLive() { turn.x = turn.t = 90; pop.x = pop.t = 1; turn.v = pop.v = 0; },
  onReplay() { clickAt = -Infinity; },
  HERO: { onClick(id, p, K) { clickAt = K.t; } },
});

// a generous ring round the key's axis, so the whole key face is an easy target whatever its turn
function ringAt3(K, x, z) {
  return Array.from({ length: 24 }, (_, k) => { const a = (2 * Math.PI * k) / 24; return K.P(x + 16 * Math.cos(a), BT + 24, z + 16 * Math.sin(a)); });
}
