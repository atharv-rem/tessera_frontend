/* Shared set-up for the homepage result figures (app/_home/proof-figure.tsx embeds them).
   Every figure draws on the Linejig kernel (kernel/linejig.js, MIT) in its Brand style, with the mascot's blue as the
   one colour (light blue on the light plate, deep blue on the dark one). The card's art slot is wide and short, so the
   fit lets a wide object use the width beside the 5:4 plate.
   A click that misses the hero is handed to the host page, so the card around the figure still works as a link. */
import { createFigure } from './kernel/linejig.js';

/** The mascot's blue for the theme the figure opens in (a host's ?brand= or brand message wins): light by day, deep at night. */
const THEME = new URLSearchParams(location.search).get('theme') || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
export const BLUE = THEME === 'dark' ? '#1d5ef7' : '#7cc6fa';

/** The kernel fits a 5:4 plate inside the window; widen the fit so a wide object fills a wide window instead. */
function wideFit(points, { maxW = 2.6, maxH = 1.05 } = {}) {
  const W = innerWidth, H = innerHeight, PW = Math.max(40, Math.floor(Math.min(W - 32, (H - 32) * 1.25, H)));
  return { points, width: Math.min(maxW, (0.9 * W) / PW), height: Math.min(maxH, (0.84 * H) / (0.8 * PW)) };
}

/** An ellipse footprint, a across u and b across v, with outward normals. */
export function ell(a, b, n = 28) {
  return Array.from({ length: n }, (_, k) => {
    const t = (2 * Math.PI * k) / n, u = a * Math.cos(t), v = b * Math.sin(t), nu = u / (a * a), nv = v / (b * b), l = Math.hypot(nu, nv);
    return { u, v, nu: nu / l, nv: nv / l };
  });
}

/** The outline of a round tube of radius r along a world path: in an orthographic view it is the projected centre
 *  line offset by r on each side, with round ends. Returns a closed plate polygon. */
export function tube(K, path, r) {
  const pts = path.map((q) => K.P(...q)), R = r * K.S, left = [], right = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    left.push([pts[i][0] - dy * R, pts[i][1] + dx * R]); right.push([pts[i][0] + dy * R, pts[i][1] - dx * R]);
  }
  const cap = (c, from, n = 8) => { const a0 = Math.atan2(from[1] - c[1], from[0] - c[0]);
    return Array.from({ length: n - 1 }, (_, k) => { const a = a0 + (Math.PI * (k + 1)) / n; return [c[0] + R * Math.cos(a), c[1] + R * Math.sin(a)]; }); };
  return [...left, ...cap(pts[pts.length - 1], left[left.length - 1]), ...right.reverse(), ...cap(pts[0], right[right.length - 1])];
}

export function figure(def) {
  let kit = null;
  const state = def.state;
  const fig = createFigure({
    style: 'brand', brand: { color: BLUE }, intros: ['stack', 'draw'],
    ...def,
    fit: wideFit(def.fitPoints, def.fitOptions),
    state(K) { kit = K; return state(K); },
  });

  // A tap or click that is not on the hero and not a drag opens the card's page.
  let down = null;
  addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; }, true);
  addEventListener('pointerup', (e) => {
    if (!down || window.parent === window) return;
    const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]); down = null;
    if (moved < 6 && !kit?.hover) window.parent.postMessage({ type: 'tessera:open' }, location.origin);
  }, true);
  return fig;
}
