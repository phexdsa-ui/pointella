// Gate Racer's course (docs/gate-racer.md): a closed main track and the side tracks its rifts lead to. Numbers only, no
// picture and no chance: the same course every time.
//
//   createCourse(plan = RIM_RUN)  -> { name, laps, tracks: [main, side, ...], rifts, field }
//   track  { id, name, len, closed, gates: [{ s, x, y, r }], rocks: [{ s, x, y, r }], at(s, out), sight }
//   rift   { from, x, y, r, track, to }   on the main track at `from`; its side track ends at `to` on the main track
//   at(s)  { p, t, u, r, bend: [right, up] }   place, forward, up, right there, and how much the track bends (1 / radius) to the right and up
//   lineAt(a, b, s)   where the clean line from spot a to spot b ({ s, x, y }) is at s: no rock lies on it
// Places across the track: x to the right, y up, inside the ellipse FIELD.
export const FIELD = Object.freeze({ x: 10.5, y: 7 });
const STEP = 2; // a sample of the curve every so many units

export function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], sub = (a, b) => add(a, b, -1), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix = (a, b, f) => [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
const smooth = (u) => { const k = Math.min(1, Math.max(0, u)); return k * k * (3 - 2 * k); };

// a smooth curve through the points, sampled evenly, with a frame at each sample. rolls: [from, to, turns], a corkscrew
function curve(points, closed, rolls = []) {
  const n = points.length, P = (i) => (closed ? points[(i + n) % n] : points[Math.min(n - 1, Math.max(0, i))]), fine = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) for (let k = 0; k < 60; k++) {
    const [a, b, c, d] = [P(i - 1), P(i), P(i + 1), P(i + 2)], t = k / 60;
    fine.push([0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)));
  }
  fine.push(closed ? fine[0] : points[n - 1]);
  const run = [0]; for (let i = 1; i < fine.length; i++) run.push(run[i - 1] + Math.hypot(...sub(fine[i], fine[i - 1])));
  const len = run.at(-1), count = Math.round(len / STEP), gap = len / count, pos = []; let k = 0;
  for (let i = 0; i < count + (closed ? 0 : 1); i++) { const s = i * gap; while (k < run.length - 2 && run[k + 1] < s) k++; pos.push(mix(fine[k], fine[k + 1], (s - run[k]) / (run[k + 1] - run[k] || 1))); }
  const m = pos.length, I = (i) => (closed ? (i + m) % m : Math.min(m - 1, Math.max(0, i)));
  const tan = pos.map((_, i) => unit(sub(pos[I(i + 2)], pos[I(i - 2)])));
  const turn = tan.map((_, i) => { const a = I(i - 8), b = I(i + 8), d = closed ? 16 : b - a; return sub(tan[b], tan[a]).map((v) => v / (d * gap)); });
  const frames = tan.map((t, i) => {
    const flat = unit(cross(t, [0, 1, 0])), up = cross(flat, t); let a = Math.max(-0.7, Math.min(0.7, dot(turn[i], flat) * 95)); // it leans into its curves
    for (const [from, to, turns] of rolls) a += smooth((i * gap - from) / (to - from)) * turns * Math.PI * 2;
    const c = Math.cos(a), s = Math.sin(a), u = add(up.map((v) => v * c), flat, s), r = cross(t, u);
    return { p: pos[i], t, u, r, bend: [dot(turn[i], r), dot(turn[i], u)] };
  });
  const at = (s) => {
    if (closed) s = ((s % len) + len) % len;
    const over = closed ? 0 : s < 0 ? s : Math.max(0, s - len), q = (s - over) / gap, i = Math.min(Math.floor(q), closed ? m - 1 : m - 2), a = frames[i], b = frames[I(i + 1)], f = q - i;
    const t = unit(mix(a.t, b.t, f)), u0 = mix(a.u, b.u, f), u = unit(sub(u0, t.map((v) => v * dot(u0, t)))), p = mix(a.p, b.p, f);
    return { p: over ? add(p, t, over) : p, t, u, r: cross(t, u), bend: over ? [0, 0] : [a.bend[0] + (b.bend[0] - a.bend[0]) * f, a.bend[1] + (b.bend[1] - a.bend[1]) * f] };
  };
  return { len, at, closed };
}

export const lineAt = (a, b, s) => { const f = smooth((s - a.s) / (b.s - a.s)); return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }; };
export const reach = (x, y) => Math.hypot(x / FIELD.x, y / FIELD.y); // 1 at the edge of the field

function layGates(len, { from, to = len, gap, size, swing, seed }) {
  const rnd = seeded(seed), out = []; let x = 0, y = 0, s = from;
  while (s < to) {
    out.push({ s, x, y, r: size });
    for (let k = 0; k < 40; k++) { const a = rnd() * Math.PI * 2, d = swing * (0.5 + rnd() * 0.5), nx = x + Math.cos(a) * d, ny = y + Math.sin(a) * d * 0.7; if (reach(nx, ny) < 0.66) { x = nx; y = ny; break; } }
    s += gap * (0.88 + rnd() * 0.24);
  }
  return out;
}
// rocks beside the clean lines, never on them and never in a gate
function layRocks(track, lines, { every, seed, big = 2.6 }) {
  const rnd = seeded(seed), out = [];
  for (let s = 150; s < track.len - 40; s += every * (0.6 + rnd() * 0.8)) for (let k = 0; k < 30; k++) {
    const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()), r = 1.1 + rnd() * (big - 1.1), o = { s, x: Math.cos(a) * d * FIELD.x, y: Math.sin(a) * d * FIELD.y, r };
    const clear = lines.every(([p, q]) => { if (s < p.s - r - 4 || s > q.s + r + 4) return true; for (const e of [-r, 0, r]) { const l = lineAt(p, q, s + e); if (Math.hypot(l.x - o.x, l.y - o.y) < r + 2.4) return false; } return true; })
      && track.gates.every((g) => Math.abs(g.s - s) > 9 || Math.hypot(g.x - o.x, g.y - o.y) > g.r + r + 1);
    if (clear) { out.push(o); break; }
  }
  return out;
}

export function createCourse(plan = RIM_RUN) {
  const make = (T, closed) => Object.assign(curve(T.points, closed, T.rolls), { id: T.id, name: T.name, gates: [], rocks: [] });
  const main = make(plan.main, true); main.gates = layGates(main.len, { ...plan.main.gates, to: main.len - 70 });
  const sides = plan.sides.map((S) => { const t = make(S, false); t.gates = layGates(t.len, { ...S.gates, to: t.len - 40 }); return t; });
  const rifts = plan.sides.map((S, i) => { // halfway between two gates, at the edge the next gate is not at
    const g = main.gates, k = g.findIndex((q) => q.s > S.from) , a = g[k], b = g[k + 1], side = a.x + b.x > 0 ? -1 : 1;
    return { from: a.s + (b.s - a.s) * 0.62, x: side * 7.2, y: S.y ?? 0, r: 2.9, track: i + 1, to: S.to };
  }).sort((a, b) => a.from - b.from);
  const chain = (T) => T.gates.slice(1).map((g, i) => [T.gates[i], g]);
  const ways = rifts.map((r) => [main.gates.findLast((g) => g.s < r.from), { s: r.from, x: r.x, y: r.y }]);
  main.rocks = layRocks(main, [...chain(main), ...ways, ...rifts.map((r) => [{ s: r.to, x: 0, y: 0 }, main.gates.find((g) => g.s > r.to + 20)])], plan.main.rocks);
  sides.forEach((t, i) => { t.rocks = layRocks(t, [[{ s: 0, x: 0, y: 0 }, t.gates[0]], ...chain(t), [t.gates.at(-1), { s: t.len, x: 0, y: 0 }]], plan.sides[i].rocks); });
  return { name: plan.name, laps: plan.laps, tracks: [main, ...sides], rifts, field: FIELD };
}

// The first course. points: the curve goes through them; gates: gap apart, swing: how far the next one may be to the side;
// a side track: its rift is near `from` on the main track, it ends at `to`.
export const RIM_RUN = {
  name: 'Rim Run', laps: 3,
  main: {
    id: 'rim', name: 'The Rim', rolls: [[1700, 2060, 1]],
    points: [[0, 0, 0], [0, 0, -260], [60, 30, -520], [290, 70, -690], [570, 40, -620], [690, -40, -390], [600, -60, -150], [640, 10, 90], [830, 70, 270], [860, 40, 520], [640, -30, 690], [370, -50, 640], [210, 10, 470], [60, 40, 330], [0, 10, 170]],
    gates: { from: 130, gap: 108, size: 3.4, swing: 8, seed: 11 }, rocks: { every: 62, seed: 5 },
  },
  sides: [
    { id: 'whales', name: 'Whale road', from: 560, to: 1540, y: 1.5, points: [[0, 0, 0], [0, 10, -170], [70, 40, -330], [30, 20, -510], [-60, -10, -660]],
      gates: { from: 90, gap: 96, size: 3.2, swing: 7, seed: 21 }, rocks: { every: 90, seed: 3, big: 2 } },
    { id: 'maw', name: 'The Maw', from: 2080, to: 2960, y: -1.5, rolls: [[120, 420, -1]], points: [[0, 0, 0], [0, -20, -160], [-70, -50, -300], [-10, -20, -450], [60, 20, -580]],
      gates: { from: 80, gap: 84, size: 2.7, swing: 7.5, seed: 33 }, rocks: { every: 26, seed: 8 } },
  ],
};
