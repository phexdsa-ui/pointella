// Last Man Standing: the shapes a system's main belt can have (Phex 2026-12-31: "you can give them some variety. they all are double rings",
// "there are no real rules. you are allowed to be creative").
// No DOM: the rules build their rocks from it (system.js), the 3D view and the System designer (system-space.js) and the galaxy map draw it.
//
//   shapeFor(seed, layout, special)      which one a galaxy system has: a key of SHAPES
//   layBelt(shape, seed, mid, k)         { laps, rocks: [{ b, a, d, r }], hives: [3], ores: [6] }   b: the band it turns with, a, d: where on it,
//                                        laps: minutes a round for each band. mid: the belt's middle; null for 'double', which system.js builds itself
//   beltSpots(shape, seed, mid, k, n)    about n of its rocks as [a, d / mid], for a small picture
//
// Everything stays within REACH of the middle, as the double ring does: the planets' ways, where ships start and what players built outside keep clear.
// The rules depend on it, so it is made of whole numbers and of + and x only (the same on every phone and the server), and the shapes and their numbers
// are never changed for a system without raising RULES_VERSION. Every shape leaves a way through at all times (tests/test-lms-belts.html).
const TAU = Math.PI * 2;
export const SHAPES = Object.freeze({ double: 'Double ring', single: 'Thick ring', triple: 'Triple ring', spiral: 'Spiral', wave: 'Wave', field: 'Loose field', clumps: 'Clumps', braid: 'Braid', crescent: 'Crescent', necklace: 'Necklace' });
export const REACH = 430;   // at the reference size
const ODDS = { double: 3, single: 2, triple: 2, spiral: 3, wave: 3, field: 3, clumps: 3, braid: 3, crescent: 3, necklace: 3 };   // choice

// a small generator of whole numbers of its own, so that the rest of a system keeps its dice
const dice = (seed, salt) => { let q = ((seed >>> 0) % 2147480000 + salt) % 2147483646 + 1; const r = () => (q = (q * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 4; i++) r(); return r; };
export function shapeFor(seed, layout, special) {
  if (special === 'graveyard') return 'clumps';   // the wrecks lie in heaps
  const w = Object.entries(ODDS).map(([id, n]) => [id, layout === 'rubble' && id === 'field' ? 9 : n]); let x = dice(seed, 7919)() * w.reduce((s, [, n]) => s + n, 0);
  for (const [id, n] of w) if ((x -= n) < 0) return id; return 'double';
}
// a triangle-like wave out of + and x, -1 to 1, smooth at its tops: u in rounds
const wave = (u) => { const f = u - Math.floor(u), t = f < 0.5 ? f * 4 - 1 : 3 - f * 4; return t * (1.5 - 0.5 * t * t); };
const off = (a, b) => { const x = (a - b) / TAU; return (x - Math.floor(x + 0.5)) * TAU; };   // from b to a, the short way round

export function layBelt(shape, seed, mid, k = 1) {
  if (!Object.hasOwn(LAY, shape)) return null;
  const rnd = dice(seed, 104729), out = { laps: [120], rocks: [], hives: [], ores: [] };
  const put = (a, d, r, b = 0) => { const x = (d - mid) / k; if ((x < 0 ? -x : x) + r <= REACH) out.rocks.push({ b, a: a - TAU * Math.floor(a / TAU), d, r }); }, size = (lo, hi) => lo + rnd() * (hi - lo);
  // a line of rocks from angle a0 on, `round` far, at the distance dist(u) (u from 0 to 1), step apart, without the gaps
  const line = (a0, round, dist, { step = 150, r = [95, 120], gaps = [], half = 0, b = 0, loose = 40 }) => { const n = Math.round(round * mid / (step * k)); for (let i = 0; i < n; i++) { const a = a0 + round * i / n; const d = dist(i / n) + (rnd() - 0.5) * loose * k, s = size(...r); if (!gaps.some((g) => { const x = off(a, g) * mid; return (x < 0 ? -x : x) < half * k; })) put(a, d, s, b); } };
  LAY[shape]({ mid, k, rnd, out, put, size, line });
  // lairs and ore keep some room round them
  const near = (o, q, room) => { if (o.b !== q.b) return false; const x = off(o.a, q.a) * mid, y = o.d - q.d, l = room * k + o.r; return x * x + y * y < l * l; };
  out.rocks = out.rocks.filter((o) => !out.hives.some((q) => near(o, q, 130)) && !out.ores.some((q) => near(o, q, 25)));
  return out;
}
const even = (n, from = 0) => Array.from({ length: n }, (_, i) => from + i * TAU / n);
const LAY = {
  // one thick wall with five gates
  single({ mid, k, out, line }) {
    const gaps = even(5); for (const s of [-1, 1]) line(s > 0 ? 0 : 75 * k / mid, TAU, () => mid + s * 72 * k, { r: [95, 125], gaps, half: 330 });
    out.hives = even(3, 0.6).map((a) => ({ b: 0, a, d: mid + 350 * k })); out.ores = even(6, 0.3).map((a, i) => ({ b: 0, a, d: mid + (i % 2 ? 1 : -1) * 270 * k }));
  },
  // three thin rings, each at its own speed
  triple({ mid, k, out, line }) {
    out.laps = [120, 150, 180]; [[-1, 4], [0, 5], [1, 3]].forEach(([s, n], b) => line(0, TAU, () => mid + s * 335 * k, { step: 105, r: [58, 70], gaps: even(n), half: 270, b, loose: 12 }));
    out.hives = even(3, 0.7).map((a) => ({ b: 0, a, d: mid + 168 * k })); out.ores = even(6, 0.2).map((a, i) => ({ b: 0, a, d: mid + (i % 2 ? 1 : -1) * 168 * k }));
  },
  // arms from the inside to the outside, a way between each two
  spiral({ mid, k, rnd, out, line }) {
    const n = rnd() < 0.5 ? 3 : 4, span = 1.35 * TAU / n, way = rnd() < 0.5 ? 1 : -1, at = (u) => mid + way * (u - 0.5) * 590 * k;
    for (const a of even(n)) line(a - span / 2, span, at, { r: [88, 116] });
    out.hives = even(n, TAU / n / 2).slice(0, 3).map((a) => ({ b: 0, a, d: mid }));
    for (let i = 0; i < 6; i++) { const u = i % 2 ? 0.62 : 0.38; out.ores.push({ b: 0, a: Math.floor(i / 2) * TAU / n - span / 2 + span * u, d: at(u) + (i % 2 ? -1 : 1) * 165 * k }); }
  },
  // one ring that swings in and out
  wave({ mid, k, rnd, out, line }) {
    const n = 6 + 3 * Math.floor(rnd() * 2), high = 215 * k; line(0, TAU, (u) => mid + high * wave(u * n), { r: [92, 115], gaps: even(4, 0.35), half: 310 });
    // tops lie at u * n = 0.5, bottoms at 0: a lair in every third bay, ore in the bays beside it
    const bay = (i, top) => (i + (top ? 0.5 : 0)) * TAU / n; for (let i = 0; i < 3; i++) { const m = i * n / 3; out.hives.push({ b: 0, a: bay(m, true), d: mid - high * 0.8 }); out.ores.push({ b: 0, a: bay(m + 1, true), d: mid + high - 165 * k }, { b: 0, a: bay(m + 1, false), d: mid - high + 165 * k }); }
  },
  // no wall at all: single rocks, large and small, fleets fly between them
  field({ mid, k, rnd, out, put }) {
    const n = Math.round(TAU * mid / (310 * k)); for (let row = 0; row < 3; row++) for (let i = 0; i < n; i++) { const a = (i + row * 0.5 + (rnd() - 0.5) * 0.4) * TAU / n, d = mid + ((row - 1) * 270 + (rnd() - 0.5) * 110) * k, q = rnd(), r = 42 + 80 * q * q; if (rnd() > 0.1) put(a, d, r); }
    out.hives = even(3, 0.5).map((a) => ({ b: 0, a, d: mid })); out.ores = even(6, 0.1).map((a, i) => ({ b: 0, a, d: mid + (i % 2 ? 1 : -1) * 200 * k }));
  },
  // two strands that cross over and over, an eye between each two crossings: every second one is open on both sides, the others on one
  braid({ mid, k, rnd, out, line }) {
    const n = 5 + Math.floor(rnd() * 3), high = 270 * k, eye = (i) => (i + 0.5) * TAU / n / 2;   // eyes: 2 n of them
    for (const s of [-1, 1]) line(0, TAU, (u) => mid + s * high * wave(u * n + 0.25), { step: 125, r: [66, 88], loose: 20, gaps: Array.from({ length: s > 0 ? 2 * n : n }, (_, i) => eye(s > 0 ? i : 2 * i)), half: 200 });
    out.hives = [0, 1, 2].map((i) => ({ b: 0, a: eye(Math.floor(i * 2 * n / 3)), d: mid })); out.ores = [0, 1, 2].flatMap((i) => { const e = Math.floor(i * 2 * n / 3) + 1; return [{ b: 0, a: eye(e), d: mid + 60 * k }, { b: 0, a: eye(e + 1), d: mid - 60 * k }]; });
  },
  // heavy on one side, thinning out to nothing on the other
  crescent({ mid, k, rnd, out, put, size }) {
    const from = rnd() * TAU, n = Math.round(TAU * mid / (155 * k)), gaps = [-1.5, -0.75, 0, 0.75, 1.5];
    for (let row = -2; row <= 2; row++) for (let i = 0; i < n; i++) { const x = off((i + (row % 2 ? 0.5 : 0)) * TAU / n, 0), far = x < 0 ? -x : x, thick = 1 - far / 2.7, s = size(76, 116) * (0.45 + 0.6 * thick), j = (rnd() - 0.5) * 36; if (thick > 0 && (row < 0 ? -row : row) <= thick * 2.6 && !gaps.some((g) => { const q = (x - g) * mid; return (q < 0 ? -q : q) < 320 * k; })) put(from + x, mid + (row * 145 + j) * k, s); }
    out.hives = [0, -0.75, 0.75].map((a) => ({ b: 0, a: from + a, d: mid })); out.ores = [-1.5, 1.5, -2.3, 2.3, -2.9, 2.9].map((a) => ({ b: 0, a: from + a, d: mid + (a < 0 && a > -2 ? 1 : -1) * 190 * k }));
  },
  // small rings of rocks strung round the star, each with two doors; lairs and ore lie inside
  necklace({ mid, k, rnd, out, put, size }) {
    const wide = 325, n = Math.floor(TAU * mid / (1000 * k)), m = 16; for (let i = 0; i < n; i++) { const door = rnd(), a0 = i * TAU / n; for (let j = 0; j < m; j++) { const u = j / m, q = (u - door) * 2, e = q - Math.floor(q + 0.5); if ((e < 0 ? -e : e) < 0.2) continue; put(a0 + wide * wave(u + 0.25) * k / mid, mid + wide * wave(u) * k, size(62, 82)); }
      put(a0 + TAU / n / 2, mid + (rnd() - 0.5) * 80 * k, size(40, 56)); }
    out.hives = [0, 1, 2].map((i) => ({ b: 0, a: Math.floor(i * n / 3) * TAU / n, d: mid })); out.ores = [0, 1, 2].flatMap((i) => { const e = Math.floor(i * n / 3) + 1; return [{ b: 0, a: e * TAU / n, d: mid }, { b: 0, a: (e + (n >= 9 ? 1 : 0.5)) * TAU / n, d: mid + (n >= 9 ? 0 : 200 * k) }]; });
  },
  // heaps with open space between
  clumps({ mid, k, rnd, out, put, size }) {
    const n = 6 + Math.floor(rnd() * 3), at = even(n); for (const a0 of at) { const wide = size(420, 640), high = size(250, 330); for (let y = -2; y <= 2; y++) for (let x = -5; x <= 5; x++) { const u = (x + (y % 2 ? 0.5 : 0)) * 165 + (rnd() - 0.5) * 50, v = y * 145 + (rnd() - 0.5) * 50, e = u * u / wide / wide + v * v / high / high, s = size(80, 122) * (1.1 - 0.35 * e); if (e < 1) put(a0 + u * k / mid, mid + v * k, s); } }
    for (let i = 0; i < n * 3; i++) put(rnd() * TAU, mid + (rnd() - 0.5) * 640 * k, size(34, 58));   // and some lost ones
    out.hives = [0, 1, 2].map((i) => ({ b: 0, a: at[Math.floor(i * n / 3)] + TAU / n / 2, d: mid })); out.ores = [0, 1, 2].flatMap((i) => { const a = at[Math.floor(i * n / 3)]; return [{ b: 0, a: a + 0.05, d: mid + 345 * k }, { b: 0, a: a - 0.05, d: mid - 345 * k }]; });
  },
};
export function beltSpots(shape, seed, mid, k, n) { const l = layBelt(shape, seed, mid, k)?.rocks; if (!l) return null; const step = Math.max(1, l.length / n), out = []; for (let i = 0; i < l.length; i += step) { const o = l[Math.floor(i)]; out.push([o.a, o.d / mid]); } return out; }
