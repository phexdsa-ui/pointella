// Shapes the Orb fleet did not have, made for the Ship designer from the same pieces and texture (shapes.js,
// docs/ship-designer.md): a keel, a wing, a side engine, a bridge, a turret, a dish, a fork, a big drive.
//
// What stands on a hull grows along +z from its foot at 0, the stern is +x and up is +y, so a wing on the back of a hull
// is a fin without any change (parts.js turns them there).
import { AX, FORE, TAU, TILE, ball, bundle, cross, greeble, hash, inTile, mix, norm, PX, rod } from './shapes.js';

const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], flip = (v) => v.map((q) => -q);
// a place on the big plates of the ball's texture: x, y from -0.7 to 0.7; dark: the lower half
const onHull = (x, y, dark) => [((dark ? 1024 : 0) + 512 + x * 500) / PX, (512 + y * 500) / PX];

// a flat piece of armour: four corners [x, z, half thickness], hull plates above and dark ones below, machinery at its edges
function slab(m, C, y = 0, shift = [0, 0]) {
  const at = (u, v, s) => { const p = [0, 1, 2].map((q) => mix(mix(C[0][q], C[1][q], u), mix(C[3][q], C[2][q], u), v)); return [p[0], y + p[2] * s, p[1]]; };
  for (const s of [1, -1]) m.grid(m.low ? 1 : 6, m.low ? 1 : 6, (u, v) => { const a = at(u, v, s), b = at(Math.min(1, u + 0.01), v, s), c = at(u, Math.min(1, v + 0.01), s), d = at(Math.max(0, u - 0.01), v, s), e = at(u, Math.max(0, v - 0.01), s), n = norm(cross(c.map((q, k) => q - e[k]), b.map((q, k) => q - d[k]))); return [a, n[1] * s < 0 ? flip(n) : n]; },
    (u, v) => { const p = at(u, v, s); return onHull(p[0] * 0.42 + shift[0], p[2] * 0.42 + shift[1], s < 0); });
  for (let k = 0; k < 4; k++) { // the four edges
    const a = C[k], b = C[(k + 1) % 4], n = norm([b[1] - a[1], 0, a[0] - b[0]]), mid = [(C[0][0] + C[2][0]) / 2, (C[0][1] + C[2][1]) / 2], out = (a[0] - mid[0]) * n[0] + (a[1] - mid[1]) * n[2] < 0 ? flip(n) : n, w = Math.hypot(b[0] - a[0], b[1] - a[1]);
    m.grid(m.low ? 1 : 4, 1, (u, v) => [[mix(a[0], b[0], u), y + mix(a[2], b[2], u) * (v * 2 - 1), mix(a[1], b[1], u)], out], (u, v) => inTile(TILE.works, 0.05 + k * 0.1 + u * Math.min(0.5, w * 0.6), 0.2 + v * 0.16));
  }
}

// A swept wing of three plates on two spars, a pipe along its front edge, light at its back edge and a gun at its tip
export function wing(m, low, R) {
  const L = 1.75, front = (z) => -0.62 + z * 0.62, back = (z) => 0.52 + z * 0.3, H = (z) => mix(0.085, 0.028, z / L), G = 0.025;
  const cuts = [0.12, 0.66, 1.2, L];
  for (let i = 0; i < 3; i++) { const a = cuts[i] + (i ? G : 0), b = cuts[i + 1] - G, split = i < 2 ? 0.56 : 1, y = [0, 0.018, -0.004][i];
    const x = (z, k) => mix(front(z), back(z), k);
    slab(m, [[x(a, 0), a, H(a)], [x(a, split - (i < 2 ? 0.015 : 0)), a, H(a)], [x(b, split - (i < 2 ? 0.015 : 0)), b, H(b)], [x(b, 0), b, H(b)]], y, [i * 0.1 - 0.1, i * 0.13 - 0.5]);
    if (i < 2) slab(m, [[x(a, split + 0.015), a, H(a) * 0.72], [x(a, 1), a, H(a) * 0.4], [x(b, 1), b, H(b) * 0.4], [x(b, split + 0.015), b, H(b) * 0.72]], y, [i * 0.1 + 0.05, i * 0.1 - 0.3]); }
  for (const k of [0.3, 0.62]) { const p = [mix(front(0), back(0), k), 0, -0.12], q = [mix(front(L), back(L), k), 0, L * 0.97], d = q.map((v, i) => v - p[i]); m.turned([[0.05, 0], [0.022, Math.hypot(...d)]], low ? 5 : 12, p, d, 'pipe'); } // the spars, seen in the gaps
  { const p = [front(-0.05) - 0.01, 0, -0.05], q = [front(L), 0, L], d = q.map((v, i) => v - p[i]), n = Math.hypot(...d); m.turned(low ? [[0.055, 0], [0.028, n]] : [[0.055, 0], [0.05, n * 0.3, 'pipe'], [0.066, n * 0.3], [0.064, n * 0.34, 'red'], [0.043, n * 0.62, 'pipe'], [0.056, n * 0.62], [0.054, n * 0.65, 'slate'], [0.028, n]], low ? 5 : 14, p, d, 'slate'); }
  m.box([0, 0, 0.05], [1.02, 0.2, 0.2], AX, 'works'); m.box([-0.02, 0, 0.0], [0.8, 0.28, 0.12], AX, 'slate'); // the root
  m.put({ at: [front(L), 0, L + 0.03], turn: [[0, 0, 1], Y, [-1, 0, 0]] }, () => rod(m, 0, 0, 0.4, 1.05, 0.034, { red: [0.3, 0.6], seg: low ? 5 : 12, R, low })); // the tip's gun, to the front
  if (low) return;
  for (const sd of [1, -1]) { // machinery along the wing's back, low and in line with it, and hatches further out
    for (let i = 0; i < 26; i++) { const z = 0.16 + i * 0.019, k = 0.42 + (i % 3) * 0.07 + R() * 0.03; m.box([mix(front(z), back(z), k), sd * (H(z) + 0.006), z], [0.05 + R() * 0.07, 0.018 + R() * 0.02, 0.016], AX, i % 4 ? 'works' : 'slate'); }
    for (let i = 0; i < 9; i++) { const z = 0.76 + i * 0.1; if (Math.abs(z - 1.2) > 0.05) m.box([mix(front(z), back(z), 0.3), sd * (H(z) + 0.012), z], [0.07, 0.014, 0.05], AX, 'slate'); }
  }
  for (let i = 0; i < 7; i++) { const z = 0.24 + i * 0.14; m.box([back(z) + 0.004, 0, z], [0.014, 0.022, 0.09], AX, 'glow'); }
}

// An engine of its own on an arm
export function pod(m, low, R) {
  const z = 0.56, S = low ? 8 : 30;
  for (const s of [-1, 1]) m.turned([[0.055, 0], [0.045, 0.42]], low ? 5 : 12, [s * 0.16, 0, -0.06], Z, s > 0 ? 'red' : 'pipe');
  m.box([0, 0, 0.0], [0.62, 0.2, 0.14], AX, 'works'); m.box([0, 0.0, 0.2], [0.5, 0.06, 0.4], AX, 'slate');
  m.turned([[0.1, -0.5, 'dark'], [0.14, -0.62, 'slate'], [0.17, -0.64], [0.2, -0.58], [0.235, -0.4], [0.235, -0.34, 'works'], [0.25, -0.33], [0.25, -0.22], [0.235, -0.21, 'slate'], [0.235, 0.16], [0.215, 0.18, 'works'], [0.215, 0.34], [0.19, 0.36, 'pipe'], [0.21, 0.66], [0.17, 0.66, 'dark'], [0.14, 0.5, 'glow'], [1e-4, 0.5]], S, [0, 0, z], X, 'slate');
  m.turned([[0.1, -0.5], [1e-4, -0.46]], S, [0, 0, z], X, 'dark');
  if (low) return;
  for (const [y, q] of [[0.17, 0.2], [-0.17, 0.2], [0.0, 0.27]]) m.turned([[0.03, 0], [0.03, 0.5], [0.04, 0.5], [0.04, 0.56], [0.03, 0.56], [0.03, 0.86]], 10, [-0.32, y, z + q * 0.86], X, 'pipe');
  for (let i = 0; i < 90; i++) { const a = R() * TAU, x = R() < 0.6 ? 0.17 + R() * 0.17 : -0.34 + R() * 0.12, q = x > 0 ? 0.215 : 0.25, o = [0, Math.sin(a), Math.cos(a)]; m.box([x, o[1] * q, z + o[2] * q], [0.03 + R() * 0.06, 0.02 + R() * 0.03, 0.02 + R() * 0.04], [X, o, cross(X, o)], R() > 0.5 ? 'works' : 'pipe'); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, o = [0, Math.sin(a), Math.cos(a)]; m.box([0.52, o[1] * 0.2, z + o[2] * 0.2], [0.24, 0.018, 0.03], [X, cross(X, o), o], 'slate'); } // ribs on the bell
}

// A bridge: steps of decks with lit windows, the wheelhouse on top and its masts
export function bridge(m, low, R) {
  const D = [[0.95, 0.62, 0.1, 'works'], [0.8, 0.5, 0.13, 'city'], [0.66, 0.54, 0.035, 'slate'], [0.5, 0.36, 0.15, 'city'], [0.42, 0.42, 0.03, 'slate'], [0.26, 0.26, 0.13, 'city'], [0.3, 0.46, 0.05, 'slate'], [0.2, 0.4, 0.05, 'glow'], [0.28, 0.44, 0.03, 'slate']];
  let z = -0.06, x = 0;
  for (const [l, w, h, tile] of D) { m.box([x, 0, z + h / 2], [l, w, h], AX, tile); if (!low && tile === 'city') for (const s of [-1, 1]) for (let i = 0; i < 6; i++) m.box([x + (i / 5 - 0.5) * l * 0.92, s * (w / 2 + 0.008), z + h / 2], [0.018, 0.02, h], AX, 'slate'); z += h; x += 0.022; }
  m.turned([[0.03, 0], [0.02, 0.2], [0.012, 0.2], [0.008, 0.5]], low ? 4 : 8, [x + 0.05, 0.07, z - 0.02], Z, 'pipe'); m.turned([[0.022, 0], [0.012, 0.32]], low ? 4 : 8, [x + 0.05, -0.09, z - 0.02], Z, 'red');
  if (low) return;
  m.box([x + 0.05, 0.07, z + 0.24], [0.02, 0.2, 0.014], AX, 'pipe'); m.box([x + 0.05, 0.07, z + 0.32], [0.016, 0.12, 0.012], AX, 'pipe');
  for (let i = 0; i < 110; i++) { const q = R() < 0.5 ? 0 : 1, [l, w] = q ? [0.7, 0.46] : [0.92, 0.6], h = q ? 0.17 : 0.04; m.box([(R() - 0.5) * l + 0.02, (R() < 0.5 ? -1 : 1) * (w / 2 - R() * 0.05), h + R() * 0.03], [0.03 + R() * 0.09, 0.02 + R() * 0.05, 0.02 + R() * 0.05], AX, R() > 0.35 ? 'works' : 'slate'); }
  for (const s of [-1, 1]) m.turned([[0.05, 0], [0.05, 0.07], [0.02, 0.1], [1e-4, 0.1]], 14, [0.36, s * 0.18, 0.2], Z, 'slate');
}

// A turret: a dome on its ring, three barrels to the front
export function turret(m, low, R) {
  const S = low ? 8 : 32; m.turned([[0.3, -0.05], [0.3, 0.04], [0.26, 0.05], [0.26, 0.09]], S, [0, 0, 0], Z, 'works');
  const q = low ? 2 : 7; m.turned([...Array.from({ length: q + 1 }, (_, k) => { const g = k / q * Math.PI / 2; return [Math.max(1e-4, Math.cos(g) * 0.235), 0.09 + Math.sin(g) * 0.17]; })], S, [0, 0, 0], Z, 'slate');
  m.box([-0.14, 0, 0.15], [0.22, 0.26, 0.12], AX, 'works');
  for (const y of [-0.085, 0, 0.085]) m.turned(low ? [[0.024, 0], [0.024, 0.62]] : [[0.036, 0], [0.036, 0.12], [0.026, 0.13, 'red'], [0.026, 0.3, 'pipe'], [0.022, 0.31], [0.022, 0.56], [0.032, 0.56], [0.032, 0.64], [0.018, 0.64, 'dark'], [0.018, 0.58, 'glow'], [1e-4, 0.58]], low ? 4 : 12, [-0.2, y, 0.155], [-1, 0, 0.1], 'pipe');
  if (!low) for (let i = 0; i < 46; i++) { const a = R() * TAU, o = [Math.cos(a), Math.sin(a), 0]; m.box([o[0] * 0.29, o[1] * 0.29, 0.02 + R() * 0.05], [0.02 + R() * 0.03, 0.03 + R() * 0.04, 0.02 + R() * 0.05], [o, cross(Z, o), Z], R() > 0.5 ? 'works' : 'slate'); }
}

// A dish on a mast, looking ahead
export function dish(m, low, R) {
  m.turned([[0.13, -0.05], [0.13, 0.05], [0.07, 0.07], [0.04, 0.09, 'red'], [0.034, 0.56]], low ? 6 : 16, [0, 0, 0], Z, 'works');
  const c = [-0.06, 0, 0.52], d = norm([-1, 0, 0.35]), n = low ? 3 : 9, S = low ? 12 * m.fine : 48, P = Array.from({ length: n + 1 }, (_, k) => { const g = k / n * 1.05; return [Math.max(1e-4, Math.sin(g) * 0.4), (1 - Math.cos(g)) * 0.4]; });
  m.turned(P, S, c, d, 'slate'); m.turned([...P].reverse().map(([r, a]) => [r, a + 0.018]), S, c, d, 'works'); m.turned([[P[n][0], P[n][1]], [P[n][0] + 0.018, P[n][1] + 0.01], [P[n][0], P[n][1] + 0.02]], S, c, d, 'pipe');
  m.turned([[0.016, 0], [0.012, 0.3], [0.035, 0.31], [0.035, 0.36], [1e-4, 0.38, 'glow']], low ? 4 : 10, c, d, 'pipe');
  if (!low) for (let i = 0; i < 26; i++) m.box([(R() - 0.5) * 0.2, (R() - 0.5) * 0.2, 0.03 + R() * 0.06], [0.03 + R() * 0.03, 0.03 + R() * 0.03, 0.05], AX, 'works');
}

// A fork: two long jaws with light between them
export function fork(m, low, R) {
  m.turned([[0.4, -0.08], [0.4, 0.06], [0.34, 0.1], [0.34, 0.2], [0.24, 0.26], [1e-4, 0.26]], low ? 10 : 36, [0, 0, 0], Z, 'works');
  for (const s of [-1, 1]) {
    const J = [[0.16, 0.1, 0.13], [0.5, 0.2, 0.12], [1.15, 0.2, 0.09], [1.9, 0.09, 0.025]]; // along, from the middle, half thickness
    m.put({ turn: [Y, X, Z] }, () => { for (let k = 0; k < 3; k++) { const [a, p, h] = J[k], [b, q, g] = J[k + 1], w = [0.2, 0.17, 0.15, 0.04], e = k ? 0.012 : 0; slab(m, [[-w[k], a + e, h * 0.8], [w[k], a + e, h * 0.8], [w[k + 1], b - 0.012, g * 0.8], [-w[k + 1], b - 0.012, g * 0.8]], s * (p + q) / 2, [0, k * 0.2 - 0.4]); } });
    if (low) continue;
    m.turned([[0.03, 0], [0.03, 0.34, 'red'], [0.03, 0.95], [0.04, 0.95], [0.04, 1.02], [1e-4, 1.02]], 10, [s * 0.31, 0.07, 0.12], Z, 'pipe'); m.turned([[0.022, 0], [0.022, 1.2], [1e-4, 1.2]], 10, [s * 0.31, -0.06, 0.12], Z, 'pipe');
    for (let i = 0; i < 9; i++) m.box([s * (0.08 + (i > 4 ? (i - 4) * -0.002 : 0)), 0, 0.42 + i * 0.13], [0.02, 0.09 - i * 0.006, 0.045], AX, 'glow');
    for (let i = 0; i < 60; i++) m.box([s * (0.25 + R() * 0.05), (R() - 0.5) * 0.26, 0.2 + R() * 0.8], [0.03, 0.02 + R() * 0.04, 0.03 + R() * 0.09], AX, R() > 0.4 ? 'works' : 'slate');
  }
  if (!low) greeble(m, R, 90, 0.26, 0.38, 0.05, 0.22, 0.8);
}

// The big drive: three bells round a middle one in a frame
export const BELLS = [[0, 0, 0.27], [0, 0.4, 0.17], [0.35, -0.2, 0.17], [-0.35, -0.2, 0.17]];
export function drive(m, low, R) {
  const S = low ? 10 : 40; m.turned([[0.62, -0.12], [0.62, 0.05], [0.56, 0.09], [0.56, 0.2], [0.48, 0.24], [1e-4, 0.24]], S, [0, 0, 0], Z, 'works');
  for (const [x, y, r] of BELLS) { const k = r / 0.27; m.turned([[r * 0.55, 0.18], [r * 0.55, 0.3], [r * 0.75, 0.32, 'slate'], [r * 0.95, 0.32 + 0.28 * k], [r * 1.06, 0.32 + 0.3 * k], [r * 1.06, 0.32 + 0.36 * k], [r * 0.9, 0.32 + 0.36 * k, 'dark'], [r * 0.62, 0.32 + 0.1 * k, 'glow'], [1e-4, 0.32 + 0.1 * k]], low ? 8 : 30, [x, y, 0], Z, 'works'); }
  if (low) return;
  for (const [x, y, r] of BELLS) for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, o = [Math.cos(a), Math.sin(a), 0]; m.box([x + o[0] * r * 0.92, y + o[1] * r * 0.92, 0.32 + 0.17 * r / 0.27], [0.03, 0.02, 0.26 * r / 0.27], [o, cross(Z, o), Z], 'slate'); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU - Math.PI / 2, o = [Math.cos(a) * 0.45, Math.sin(a) * 0.45]; m.turned([[0.045, 0], [0.045, 0.2, 'red'], [0.045, 0.42], [0.06, 0.42], [0.06, 0.48], [1e-4, 0.5]], 12, [o[0], o[1], 0.16], Z, 'pipe'); }
  greeble(m, R, 200, 0.42, 0.6, 0.02, 0.26); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, o = [Math.cos(a), Math.sin(a), 0]; m.box([o[0] * 0.63, o[1] * 0.63, -0.03], [0.03, 0.09, 0.14], [o, cross(Z, o), Z], i % 6 ? 'slate' : 'glow'); }
}

// A keel: a long hull of armour round a bundle of pipes, length 2.6
export function keel(m, low, R) {
  const L = 1.3, S = low ? 8 : 8, N = low ? 1 : 5; // eight sided: a ship's body, not a pipe
  for (let i = 0; i < 4; i++) { const a = -L + i * 0.65 + 0.03, b = a + 0.59, w = (z) => 0.36 - 0.1 * Math.max(0, Math.abs(z) - 0.6), r0 = w(a), r1 = w(b);
    for (let k = 0; k < S; k++) { const g0 = (k - 0.5) / S * TAU + 0.02, g1 = (k + 0.5) / S * TAU - 0.02, P = (g, z, r) => [Math.sin(g) * r * 1.15, Math.cos(g) * r * 0.86, z], gm = k / S * TAU, n = norm([Math.sin(gm) * 0.86, Math.cos(gm) * 1.15, 0]), dark = n[1] < -0.3, lift = low ? 0 : (hash(i, k, 7) - 0.5) * 0.03;
      const at = (u, v) => { const z = mix(a, b, v), r = mix(r0, r1, v) + lift, p = P(g0, z, r), q = P(g1, z, r); return p.map((c, j) => mix(c, q[j], u)); };
      m.grid(N, N, (u, v) => [at(u, v), n], (u, v) => onHull((u - 0.5) * 0.24 + (k % 4) * 0.2 - 0.3, (v - 0.5) * 0.5 + (i % 2 ? 0.28 : -0.24), dark));
      for (const [v, d] of [[0, -1], [1, 1]]) m.grid(1, 1, (u, h) => { const p = at(u, v); return [[p[0] * mix(1, 0.8, h), p[1] * mix(1, 0.8, h), p[2]], [0, 0, d]]; }, (u, h) => inTile(TILE.works, 0.1 + u * 0.2, 0.3 + h * 0.1));
      for (const [u, e] of [[0, -1], [1, 1]]) { const t = [Math.cos(gm) * e, -Math.sin(gm) * e, 0]; m.grid(1, 1, (h, v2) => { const p = at(u, v2); return [[p[0] * mix(1, 0.86, h), p[1] * mix(1, 0.86, h), p[2]], t]; }, (h, v2) => inTile(TILE.works, 0.1 + v2 * 0.3, 0.6 + h * 0.06)); } } }
  m.turned([[0.28, -L - 0.04], [0.3, 0], [0.28, L + 0.04]], low ? 6 : 16, [0, 0, 0], Z, 'works'); // what shows in the gaps
  for (const s of [-1, 1]) m.turned([[0.33, L - 0.06], [0.33, L + 0.02], [0.27, L + 0.06], [1e-4, L + 0.06]], low ? 8 : 24, [0, 0, 0], [0, 0, s], 'works');
  if (low) return;
  for (const [x, y] of [[0.37, 0.12], [-0.37, 0.12], [0.37, -0.12], [-0.37, -0.12]]) m.turned([[0.03, 0], [0.03, 0.7], [0.042, 0.7], [0.042, 0.78], [0.03, 0.78, 'red'], [0.03, 1.4], [0.042, 1.4, 'pipe'], [0.042, 1.46], [0.03, 1.46], [0.03, 2.2]], 10, [x * 1.08, y, -1.1], Z, 'pipe');
  for (let i = 0; i < 190; i++) { const s = R() < 0.5 ? -1 : 1, z = (R() - 0.5) * 2.3; m.box([s * (0.36 + R() * 0.06), (R() - 0.5) * 0.2, z], [0.04, 0.02 + R() * 0.05, 0.03 + R() * 0.12], AX, R() > 0.4 ? 'works' : 'slate'); }
  for (let i = 0; i < 70; i++) m.box([(R() - 0.5) * 0.22, 0.3 + R() * 0.02, (R() - 0.5) * 2.2], [0.03 + R() * 0.07, 0.03, 0.03 + R() * 0.1], AX, R() > 0.4 ? 'works' : 'slate');
  for (const s of [-1, 1]) for (let i = 0; i < 15; i++) if (i % 4 !== 3) m.box([s * 0.425, 0, -1.0 + i * 0.14], [0.012, 0.018, 0.09], AX, 'glow');
}

// A small ball held out on arms
export function outrigger(m, low) {
  for (const [x, y] of [[-0.16, 0.07], [0.16, 0.07], [0, -0.1]]) m.turned([[0.04, 0], [0.04, 0.2, 'red'], [0.036, 0.5]], low ? 4 : 12, [x, y, -0.06], Z, 'pipe');
  m.box([0, 0, 0], [0.5, 0.3, 0.1], AX, 'works'); m.put({ k: 0.34, at: [0, 0, 0.72], turn: [[0, 0, -1], Y, X] }, () => ball(m, low));
}
// The rods of the small escort in their cone
export function cone(m, low, R) {
  m.turned([[0.2, -0.1], [0.3, 0.02], [0.34, 0.12], [0.34, 0.18], [0.4, 0.2], [0.4, 0.28], [0.35, 0.3], [0.35, 0.38], [1e-4, 0.38]], low ? 10 : 36, [0, 0, 0], Z, 'slate');
  if (!low) greeble(m, R, 110, 0.32, 0.4, 0.24, 0.42); m.put({ turn: FORE }, () => bundle(m, -0.3, 0.8, 1.35, low, R));
}
