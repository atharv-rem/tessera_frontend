// Accepted, 5 of 9: a sorting gate. A belt runs under a gate with three sensor lamps; past the gate, five tiles sit on
// the accepted tray (the hero, in the colour) and four lie heaped in the reject bin beside the trapdoor.
// World: x along the belt (screen right and down), y across it, z up.
import { figure } from './shared.js';

const UP = [0, 0, 1];
const ASSEMBLY = [
  { name: 'legs',    parts: 'the two belt legs',                  mountsOn: null,   from: UP },
  { name: 'belt',    parts: 'the belt bed, slats and trapdoor',   mountsOn: 'legs', from: UP },
  { name: 'gate',    parts: 'the two posts and the lintel',       mountsOn: 'belt', from: UP },
  { name: 'lamps',   parts: 'the three sensor lamps',             mountsOn: 'gate', from: UP },
  { name: 'bin',     parts: 'the reject bin',                     mountsOn: null,   from: UP },
  { name: 'rejects', parts: 'the four rejected tiles',            mountsOn: 'bin',  from: UP },
  { name: 'tray',    parts: 'the accepted tray',                  mountsOn: null,   from: UP },
  { name: 'tiles',   parts: 'the five accepted tiles (the hero)', mountsOn: 'tray', from: UP, hero: true },
];

const ZB = 24, TRAY = { x0: 52, x1: 124, y0: -36, y1: 36, z: 10 }, T = 9;   // belt top; tray; tile half-size
const SPOTS = [[66, -22], [66, 22], [88, 0], [110, -22], [110, 22]];          // the five accepted tiles, a quincunx
const REJECTS = [[-18, 44, 26, 0.35], [2, 52, 26, -0.2], [-10, 60, 26, 0.6], [-6, 50, 31, 0.1]];   // x, y, z, turn
const RELEASE = 900, IDLE = 2400;

let lifts, hoverAt = null, clickAt = null, kicked = 0;
const bump = (x) => (x > 0 && x < 1 ? Math.sin(Math.PI * x) : 0);

figure({
  id: 'accepted', ASSEMBLY, stack: { travel: 26, inRow: 90 },
  center: [-10, 0, 20], release: RELEASE, liveAt: IDLE,
  fitPoints: () => [[-152, -30, 0], [-152, 22, 0], [126, -38, 0], [126, 38, 0], [-30, 74, 0], [-50, -30, 74], [-30, 30, 74],
    [126, 38, 30], [-152, -22, 26]],
  model(K) {
    const { solid, add, layer, box, rrect, circ, turn, FZ, axes, ringAt, P } = K;
    const tile = (x, y, z, a = 0, tone = 'edge', o) => {
      const F = axes([x, y, z]), r = box(-T, -T, T, T, 3, 1.4);
      return solid(F, [turn(r[0], a), turn(r[1], a)], 0, 6, tone, 'mid', o);
    };

    layer('legs');
    solid(FZ, box(-136, -15, -124, 15, 3), 0, ZB - 6);
    layer('gate'); solid(FZ, box(-46, -30, -34, -22, 3), ZB - 6, 64);         // the far post, behind the belt
    layer('legs'); solid(FZ, box(14, -15, 26, 15, 3), 0, ZB - 6);
    layer('belt');
    solid(FZ, box(-152, -20, 44, 20, 10, 2), ZB - 6, ZB);
    for (let x = -132; x <= 30; x += 18) if (x < -50 || x > -30) add(null, [{ pts: [P(x, -16, ZB), P(x, 16, ZB)] }], 'lo');
    add(null, [{ pts: ringAt(FZ, rrect(-24, -14, -4, 14, 2), ZB), closed: true }], 'mid');   // the trapdoor
    add(null, [{ pts: [P(-14, -14, ZB), P(-14, 14, ZB)] }], 'lo~');
    layer('gate');
    solid(FZ, box(-46, 22, -34, 30, 3), ZB - 6, 64);                           // the near post
    solid(FZ, box(-50, -32, -30, 32, 4), 64, 72);                              // the lintel
    layer('lamps');
    for (const y of [-16, 0, 16]) solid(axes([-40, y, 0]), [circ(3.4, 24), null], 72, 75);
    for (const y of [-16, 0, 16]) add(ringAt(axes([-40, y, 75.2]), circ(1.6, 16), 0), [], 'mid', { fillTone: 'mid' });

    layer('bin');                                                              // beside the trapdoor, on the near side
    solid(FZ, box(-34, 34, 18, 74, 6, 2.2), 0, 24);
    layer('rejects');
    for (const [x, y, z, a] of REJECTS) tile(x, y, z, a, 'mid');

    layer('tray');
    solid(FZ, box(TRAY.x0, TRAY.y0, TRAY.x1, TRAY.y1, 8, 2.4), 0, TRAY.z);
    add(null, [{ pts: [P(44, -10, ZB - 3), P(TRAY.x0 + 4, -10, TRAY.z + 2)] }, { pts: [P(44, 10, ZB - 3), P(TRAY.x0 + 4, 10, TRAY.z + 2)] }], 'lo');   // the chute
    SPOTS.map((s, i) => [s, i]).sort((a, b) => a[0][0] + a[0][1] - b[0][0] - b[0][1]).forEach(([[x, y], i]) => {
      layer('tiles', { bucket: 'a' + i, i });
      K.hit('tile' + i, tile(x, y, TRAY.z, 0, 'hi'));
    });
  },
  state(K) {
    lifts = lifts || SPOTS.map(() => K.spring(0));
    if (!K.live) return { l: SPOTS.map((_, i) => (K.REDUCED ? 0 : 7 * bump((K.ht - RELEASE - i * 110) / 380))) };
    if (clickAt !== null) while (kicked < SPOTS.length && K.t - clickAt >= kicked * 80) lifts[kicked++].v += 160;   // a hop, tile by tile
    lifts.forEach((s, i) => { s.t = hoverAt !== null && K.t - hoverAt > i * 70 ? 5 : 0; K.step(s, K.dt); });
    const wave = (i) => (K.REDUCED || hoverAt !== null ? 0 : 5 * bump((((K.t - IDLE) % 3600) - i * 110) / 420));   // idle: a ripple every 3.6 s
    return { l: lifts.map((s, i) => Math.round((s.x + wave(i)) * 100) / 100) };
  },
  key: () => '',
  place: (K, bucket, st) => (bucket[0] === 'a' ? { off: [0, 0, st.l[+bucket.slice(1)]] } : {}),
  onReplay() { lifts?.forEach((s) => { s.x = s.t = s.v = 0; }); hoverAt = null; },
  HERO: {
    onHover(id, p, K) { if (hoverAt === null) hoverAt = K.t; },
    onLeave() { hoverAt = null; },
    onClick(id, p, K) { clickAt = K.t; kicked = 0; },
  },
});
