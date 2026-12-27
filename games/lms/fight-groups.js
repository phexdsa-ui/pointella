// Last Man Standing: who flies with whom in the 3D fight (fight-3d.js). Phex, 2026-12-26: "make formations but seriously dont cluster them
// all so dense. groups who move together or alike". Looks only: nothing here changes the game, whose map holds fighting fleets close together.
//
//   groupSize(n)                    how many fleets fly together when a side has n
//   shapeOf(type, n, kind)          their places in the group: [{ x ahead, y up, z to the right }], round its middle; kind picks the shape
//   SHAPES                          the shapes of each type
//   findRoom({ out, half, near, r, taken, turn })   the middle for a group of radius r: the nearest free place on its side of the battle,
//                                   clear of all in taken ({ x, y, z, r }); out: the way from the middle to that side, half: half its angle
export const GAP = 12;    // between the fleets of a group
export const FREE = 1.12; // a group keeps this many times its own size free
export const LAID = 8;    // up to so many fleets each flies for itself, where it is on the map

export const groupSize = (n) => Math.max(2, Math.min(8, Math.round(Math.sqrt(n) * 0.9)));

const row = (i) => [Math.ceil(i / 2), i % 2 ? 1 : -1];
export const SHAPES = Object.freeze({
  dart: {
    wedge: (i) => { const [k, s] = row(i); return [-k * 0.85, k * 0.12, s * k * 0.85]; },
    steps: (i) => [-i * 0.8, i * 0.22, i * 0.75],
    claw: (i) => { const [k, s] = row(i); return [k * 0.7, k * 0.3, s * k * 0.95]; },
  },
  lance: {
    line: (i, n) => [0, (i % 2) * 0.62, Math.floor(i / 2) - Math.ceil(n / 2) / 2],
    column: (i) => [-Math.floor(i / 2) * 1.05, (Math.floor(i / 2) % 2) * 0.35, i % 2 ? 0.5 : -0.5],
    bow: (i, n) => { const a = (i - (n - 1) / 2) / Math.max(1, n - 1) * 2.2, r = Math.max(0.7, n / 2.3); return [Math.cos(a) * r, 0, Math.sin(a) * r]; },
  },
  ward: {
    ring: (i, n) => { const a = i / n * Math.PI * 2, r = Math.max(0.55, n / 5.6); return [Math.cos(a) * r, 0, Math.sin(a) * r]; },
    gate: (i, n) => { const a = i / n * Math.PI * 2 + 0.4, r = Math.max(0.55, n / 6); return [0, Math.sin(a) * r * 0.8, Math.cos(a) * r]; },
    shield: (i) => { const y = Math.floor(i / 3); return [-Math.abs(i % 3 - 1) * 0.4, y * 0.62, (i % 3 - 1) * 0.95]; },
  },
});

export function shapeOf(type, n, kind = 0) {
  const all = Object.values(SHAPES[type]), make = all[kind % all.length], at = Array.from({ length: n }, (_, i) => make(i, n)), mid = [0, 1, 2].map((k) => at.reduce((a, p) => a + p[k], 0) / n);
  return at.map((p) => ({ x: (p[0] - mid[0]) * GAP, y: (p[1] - mid[1]) * GAP, z: (p[2] - mid[2]) * GAP }));
}

const drop = (i, base) => { let f = 1, r = 0; while (i > 0) { f /= base; r += f * (i % base); i = Math.floor(i / base); } return r; };   // Halton: even, never in rows
export function findRoom({ out, half, near, r, taken, turn = 0 }) {
  for (let k = 0; ; k++) {
    const far = near + r * 0.6 + k * 0.2, a = (drop(k + 1 + turn, 2) * 2 - 1) * half, x = Math.cos(out + a) * far, z = Math.sin(out + a) * far;
    if (half < Math.PI && Math.cos(a) * far < near) continue;   // not over to the others' side of the line
    const y = (drop(k + 1 + turn, 3) * 2 - 1) * Math.min(58, Math.max(0, far - near) * 0.42 + 5);
    if (taken.every((t) => Math.hypot(t.x - x, (t.y - y) * 1.5, t.z - z) >= (t.r + r) * FREE)) return { x, y, z };   // fleets are flat: over each other they need less room
  }
}
