// Last Man Standing: what a galaxy system holds inside, from its galaxy entry and its seed. No DOM: the
// galaxy map draws it (galaxy-view.js) and the system's world is built from it (system.js), so the two match
// (Phex 2026-12-19: "map and system content should match. aka generate some matching inners").
//
//   planOf(s)   { star, planets: [{ orb, size, look, ringed, moons, a0, sp }], belts: [main, ...extra],
//                 cloud: [[u, v, w], ...], sky, made, tilt, spin }   sky: the space behind it (system-looks.js skyFor)
//                 made: { belts: [kind, ...], comet: kind }: what they are of (madeFor there), looks only
//                 shape, shapeSeed: the main belt's shape (belt-shapes.js), which the rules know of
//   orb and belts are shares of the system's room (0 the star, 1 its edge); size too (a planet's radius);
//   look is a mood name (stars.js LOOK); sp the map's turning speed (below 0: the other way round).
//   Every system has a main belt (the world's two turning bands need one); a double belt or rubble adds rings.

//   No planet flies through another one, through a belt or through the star's corona (Phex 2026-12-28: "yes fix systems").
import { madeFor, skyFor } from './system-looks.js';
import { shapeFor } from './belt-shapes.js';
import { BELT, REF_R, STAR_KIND, SUN } from './system.js';

const TAU = Math.PI * 2;
export const ROOM = 0.92;      // the map's 1 is this share of the world's radius
export const planetR = (size) => Math.min(600, Math.max(110, size * 0.65 * REF_R));   // a planet's radius in the world, at the reference size
const LOOKS = {
  frozen: ['sky', 'ink', 'peri'],
  molten: ['coral', 'amber', 'rose'],
  any: ['mint', 'sky', 'amber', 'peri', 'coral', 'lilac'],
};
const cache = new Map();

export function planOf(s) {
  const key = `${s.seed}|${s.layout}|${s.star}|${s.heart ? 1 : 0}|${s.zone}|${s.special}|${s.home != null}`;
  let d = cache.get(key);
  if (d) return d;
  let q = (s.seed >>> 0) % 2147483646 + 1;
  const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const L = s.layout;
  const n = s.heart ? 0 : L === 'lonely' ? 1 : L === 'crowded' ? 6 + Math.floor(rnd() * 3) : L === 'rubble' ? 2 : 3 + Math.floor(rnd() * 3);
  const look = LOOKS[L] ?? LOOKS.any;
  const planets = [];
  for (let i = 0; i < n; i++) {
    const orb = L === 'lonely' ? 0.6 : 0.3 + 0.62 * (i + 0.5 + (rnd() - 0.5) * 0.4) / n;
    planets.push({ orb, size: L === 'lonely' ? 0.16 : 0.035 + rnd() * 0.05, look: look[Math.floor(rnd() * look.length)], a0: rnd() * TAU,
      sp: 0.25 / Math.sqrt(orb) * (rnd() < 0.15 ? -1 : 1), ringed: rnd() < 0.25, moons: Math.floor(rnd() * rnd() * 4) });
  }
  let belts = L === 'double' ? [0.5, 0.8] : L === 'rubble' ? [0.45, 0.62, 0.78] : L === 'classic' || L === 'crowded' ? [0.55 + rnd() * 0.2] : L === 'frozen' ? [0.85] : [];
  const cloud = [];
  if (L === 'nebula' || s.heart) for (let i = 0; i < 70; i++) { const a = rnd() * TAU, rr = Math.sqrt(rnd()) * 0.95; cloud.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.75, rnd()]); }
  const tilt = 0.55 + rnd() * 0.3, spin = rnd() * TAU;
  // a main belt everywhere (choice): where the layout has none, a thin one between the planets
  if (!belts.length) belts = [0.5 + rnd() * 0.12];
  makeRoom(planets, belts, s.star, s.fair == null ? 0 : 0.5); // a fair's station and big toys stand there (fair-art.js)
  d = Object.freeze({ star: s.star, planets, belts, cloud, sky: Object.freeze(skyFor(s.seed, s.star, L)), made: madeFor(s, belts), shape: shapeFor(s.seed, L, s.special), shapeSeed: s.seed >>> 0, tilt, spin, heart: !!s.heart });
  cache.set(key, d);
  return d;
}

// ---- every planet a way of its own
// Between the star's corona, the belts and the edge's rocks there are free rings. The planets keep their order, their number and which one is
// the largest (what players built hangs on a planet's number), and move as little as they can. Where there is room their moons and rings stay
// clear too; where even the planets alone have none, all of them get smaller by the same share.
const HALF = [BELT.half + BELT.row + 140, 150], EDGE = 720, GAP = 45;   // half a belt's width: the main one with its bands, a loose one; the rocks near the edge; between two planets
function makeRoom(planets, belts, star, inside = 0) { // inside: nothing flies nearer than that
  if (!planets.length) return;
  const corona = SUN.corona * (STAR_KIND[star] ?? STAR_KIND.yellow).c, walls = belts.map((b, i) => [b * ROOM * REF_R - HALF[i ? 1 : 0], b * ROOM * REF_R + HALF[i ? 1 : 0]]).sort((a, b) => a[0] - b[0]);
  const free = []; let from = Math.max(corona, inside * ROOM * REF_R); for (const [lo, hi] of [...walls, [REF_R - EDGE, REF_R]]) { if (lo > from) free.push([from, lo]); from = Math.max(from, hi); }
  const want = planets.map((p) => p.orb * ROOM * REF_R);
  for (const [moons, size] of [[1, 1], [0.6, 1], [0.3, 1], [0, 1], [0, 0.9], [0, 0.8], [0, 0.7], [0, 0.6], [0, 0.5], [0, 0.4]]) {
    const half = planets.map((p) => { const r = planetR(p.size * size), far = Math.max(p.ringed ? r * 1.9 : r, p.moons ? r + 270 + (p.moons - 1) * 170 : r); return r + (far - r) * moons + GAP / 2; });
    const best = split(want, half, free); if (!best) continue;
    planets.forEach((p, i) => { p.orb = best.at[i] / ROOM / REF_R; p.size *= size; }); return;
  }
}
// how many planets go into each free ring: of all ways that fit, the one that moves them least
function split(want, half, free, i = 0, k = 0) {
  if (i === want.length) return { cost: 0, at: [] }; if (k === free.length) return null;
  let best = null, wide = 0;
  for (let n = 0; i + n <= want.length; n++) {
    if (n) wide += half[i + n - 1] * 2; if (wide > free[k][1] - free[k][0]) break;
    const rest = split(want, half, free, i + n, k + 1); if (!rest) continue;
    const at = []; let end = free[k][0]; for (let j = i; j < i + n; j++) { const x = Math.max(want[j], end + half[j]); at.push(x); end = x + half[j]; }
    end = free[k][1]; for (let j = n - 1; j >= 0; j--) { at[j] = Math.min(at[j], end - half[i + j]); end = at[j] - half[i + j]; }
    const cost = rest.cost + at.reduce((sum, x, j) => sum + (x - want[i + j]) * (x - want[i + j]), 0);
    if (!best || cost < best.cost) best = { cost, at: [...at, ...rest.at] };
  }
  return best;
}
