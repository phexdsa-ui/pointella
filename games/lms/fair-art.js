// Last Man Standing: what stands in the systems of the four fairs (fairs.js, docs/lms/fairs.md): each hub's station and the big toys
// round it, as 3D models of dots like the structures (struct-art.js). Only looks, but the hub's station opens its board (aim.js).
//
//   fairSpot(g)                              { x, y, r }: where it stands in this system
//   drawFair(ctx, g, { S, z, t, W, H, name })   g.toy (rules.js) on the map's canvas; name: written under a hub's station
//   fairDots(thing, t, put, step)            its dots turned by its own clock, for the system in 3D: put(x, y, z, colour index, size, alpha), y up
//   drawBulbs(dot, pts, t, r, a)             a way of points as a chain of coloured lights that run along: a fair's border on the galaxy map
//   FAIR_THINGS                              all of them; the model of one: structModel(`fair-${thing}`)
//
// Art: its own colours and light (brand.md: art keeps its own).
import { addModels, dotBuilder as B, drawStruct, structModel } from './struct-art.js';
import { hallSpot } from './hall.js';
import { BRAND } from '../../ui/brand.js';
import { TAU } from '../../src/core/paint2d.js';

const { cos, sin, PI, max, min, round } = Math;
// a shape turned on a lathe: its outline [[radius, height], ...], filled with dots as far apart as gap; col: a colour, or (turn 0..1, height, row) -> one
function lathe(b, [cx, cy, cz], line, col, { gap = 0.045, s = 0.9, rows = 0 } = {}) {
  let row = 0;
  for (let i = 1; i < line.length; i++) {
    const [r0, y0] = line[i - 1], [r1, y1] = line[i], n = rows || max(1, round(Math.hypot(r1 - r0, y1 - y0) / gap));
    for (let k = i === 1 ? 0 : 1; k <= n; k++, row++) { const f = k / n, r = r0 + (r1 - r0) * f, y = y0 + (y1 - y0) * f, m = max(1, round(TAU * r / gap));
      for (let q = 0; q < m; q++) { const u = (q + (row % 2) / 2) / m, a = u * TAU; b.pt(cx + cos(a) * r, cy + y, cz + sin(a) * r, typeof col === 'function' ? col(u, y, row) : col, s); } }
  }
  return b;
}
const bulbs = (b, r, y, n, cols = ['amber', 'rose', 'sky', 'mint'], s = 2) => { b.light(1); for (let k = 0; k < n; k++) { const a = k / n * TAU; b.pt(cos(a) * r, y, sin(a) * r, cols[k % cols.length], s); } return b.light(0); };
const stripes = (n, ...cols) => (u) => cols[Math.floor(u * n) % cols.length];
const flag = (b, x, y, z, col) => b.seg([x, y, z], [x, y + 0.2, z], 'steel', 0.02, 0.8).grid(x, y + 0.2, z, 0.14, -0.03, 0, 0, -0.09, 0, 6, 4, col, 0.9);
// an upright ring to fly through
const hoop = (b, r, w, col, n = 110) => { for (let i = 0; i < n; i++) { const a = i / n * TAU; for (let j = 0; j < 7; j++) { const v = j / 7 * TAU, q = r + cos(v) * w; b.pt(cos(a) * q, sin(a) * q, sin(v) * w, Math.floor(i / n * 16) % 2 ? col : 'ink', 0.8); } } return b; };

const M = {
  // ---- the hubs' stations
  arena() { const b = B();
    for (let k = 0; k < 5; k++) { const r = 0.56 + k * 0.085, y = -0.3 + k * 0.1; b.poly(0, y, 0, r, 8, k % 2 ? 'steel' : 'hull', PI / 8); b.poly(0, y + 0.03, 0, r + 0.03, 8, ['coral', 'amber', 'rose', 'sky', 'coral'][k], PI / 8, 0.7); }
    b.grid(-0.3, -0.24, -0.3, 0.6, 0, 0, 0, 0, 0.6, 15, 15, 'soft', 0.7);
    for (const [x, z, c] of [[-1, -1, 'coral'], [1, -1, 'ink'], [1, 1, 'dot'], [-1, 1, 'ink']]) b.seg([x * 0.32, -0.32, z * 0.32], [x * 0.32, 0.04, z * 0.32], c, 0.02, 1.4);
    for (const y of [-0.12, -0.05, 0.02]) b.box(-0.32, y, -0.32, 0.32, y, 0.32, 'coral', 0.6);
    for (let k = 0; k < 4; k++) { const a = PI / 4 + k * PI / 2, x = cos(a) * 0.93, z = sin(a) * 0.93; b.seg([x, -0.1, z], [x, 0.62, z], 'steel', 0.025, 1); b.light(1); for (let i = -1; i <= 1; i++) b.pt(x - sin(a) * i * 0.06, 0.66, z + cos(a) * i * 0.06, 'gold', 2.6); b.light(0); }
    b.part([0, 0, 0], 0.5); for (const k of [-1, 1]) { b.sphere(k * 0.12, 0.02, 0, 0.075, k > 0 ? 'coral' : 'dot', 60, 1.1); } b.root();
    return bulbs(b, 0.99, 0.14, 32); },
  racing() { const b = B();
    b.part([0, 0, 0], 0.12).torus(0, -0.4, 0, 0.82, 0.05, 'hull', 150, 8, 0.7); for (let k = 0; k < 48; k++) { const a = k / 48 * TAU; for (const r of [0.72, 0.92]) b.pt(cos(a) * r, -0.38, sin(a) * r, k % 2 ? 'ink' : 'coral', 1.5); } b.root();
    hoop(b, 0.56, 0.05, 'dot', 150);
    for (let i = 0; i < 14; i++) for (let j = 0; j < 3; j++) b.pt(-0.33 + i * 0.05, 0.66 + j * 0.05, 0, (i + j) % 2 ? 'ink' : 'dark', 2);
    b.light(1); for (let k = 0; k < 5; k++) b.pt(-0.16 + k * 0.08, 0.6, 0.07, ['coral', 'coral', 'amber', 'amber', 'mint'][k], 3); b.light(0);
    for (const k of [-1, 1]) { b.seg([k * 0.6, -0.4, 0], [k * 0.6, 0.1, 0], 'steel', 0.02, 1); flag(b, k * 0.78, 0.0, 0.2, k > 0 ? 'mint' : 'coral'); }
    b.part([0, 0, 0], -1.1); for (const [a, c] of [[0, 'dot'], [2.1, 'mint'], [4.2, 'coral']]) { const x = cos(a) * 0.82, z = sin(a) * 0.82; b.sphere(x, -0.26, z, 0.045, 'steel', 40, 1); for (let i = 1; i < 9; i++) b.pt(cos(a + i * 0.05) * 0.82, -0.26, sin(a + i * 0.05) * 0.82, c, 1.8 - i * 0.16); }
    return b.root(); },
  market() { const b = B();
    lathe(b, [0, 0, 0], [[0.95, -0.42], [0.95, -0.34], [0.2, -0.34]], 'hull', { gap: 0.06, s: 0.7 });
    lathe(b, [0, 0, 0], [[0.03, 0.72], [0.12, 0.48], [0.34, 0.26], [0.6, 0.14], [0.6, 0.06]], stripes(16, 'coral', 'ink'), { gap: 0.036, s: 0.95 });
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; b.seg([cos(a) * 0.56, -0.34, sin(a) * 0.56], [cos(a) * 0.56, 0.08, sin(a) * 0.56], 'steel', 0.025, 0.9); }
    flag(b, 0, 0.72, 0, 'amber'); b.light(3).sphere(0, -0.12, 0, 0.12, 'gold', 90, 1.2).light(0);
    [[0.72, 0.3, 'ore'], [0.8, 1.3, 'mint'], [0.74, 2.4, 'lilac'], [0.78, 3.6, 'sky'], [0.72, 4.6, 'ore'], [0.8, 5.6, 'rose']].forEach(([r, a, c], i) => { const x = cos(a) * r, z = sin(a) * r, q = i % 2 ? 0.09 : 0.07; b.box(x - q, -0.34, z - q, x + q, -0.34 + q * 2, z + q, c, 0.9); });
    return bulbs(b, 0.62, 0.03, 32); },
  stadium() { const b = B(), at = (a, r, y, c, s) => b.pt(cos(a) * r, y, sin(a) * r * 0.74, c, s);
    for (let k = 0; k < 7; k++) { const r = 0.56 + k * 0.07, y = -0.34 + k * 0.075, n = round(TAU * r / 0.034); for (let i = 0; i < n; i++) at(i / n * TAU, r, y, (Math.floor(i / n * 24) + k) % 3 ? 'lilac' : (i + k) % 2 ? 'sky' : 'ink', 0.85); }
    for (let i = -8; i <= 8; i++) for (let j = -5; j <= 5; j++) if ((i / 8.4) ** 2 + (j / 5.4) ** 2 < 1) b.pt(i * 0.058, -0.36, j * 0.066, 'mint', 0.8);
    for (let i = 0; i < 160; i++) at(i / 160 * TAU, 1, 0.14, 'steel', 1);
    for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; b.seg([cos(a), 0.14, sin(a) * 0.74], [cos(a) * 0.92, 0.4, sin(a) * 0.68], 'steel', 0.03, 0.9); b.light(1).pt(cos(a) * 0.92, 0.42, sin(a) * 0.68, 'gold', 3).light(0); }
    b.part([0, 0.22, 0], 0.4).box(-0.13, 0.12, -0.13, 0.13, 0.34, 0.13, 'steel', 1); for (const [x, z] of [[0, 0.13], [0, -0.13], [0.13, 0], [-0.13, 0]]) for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) b.pt(x || i * 0.045, 0.23 + j * 0.055, z || i * 0.045, (i + j) % 2 ? 'amber' : 'rose', 1.3);
    return b.root(); },
  // ---- the big toys
  glove() { const b = B(); b.part([0, 0, 0], 0.3); const e = (cx, cy, cz, rx, ry, rz, c, n) => { for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; b.pt(cx + cos(a) * r * rx, cy + y * ry, cz + sin(a) * r * rz, c, 1); } };
    e(0.04, 0.26, 0, 0.44, 0.42, 0.34, 'coral', 900); e(-0.4, 0.1, 0.06, 0.17, 0.27, 0.17, 'rose', 260); lathe(b, [0.02, -0.2, 0], [[0.27, 0.05], [0.25, -0.12]], 'coral', { gap: 0.04 }); lathe(b, [0.02, -0.34, 0], [[0.29, 0], [0.31, -0.26]], (u, y) => (y < -0.2 ? 'gold' : 'ink'), { gap: 0.045 });
    for (let k = 0; k < 4; k++) b.seg([-0.1, -0.38 - k * 0.055, 0.31], [0.14, -0.4 - k * 0.055, 0.31], 'coral', 0.02, 0.9); return b.root(); },
  bell() { const b = B(); b.seg([-0.5, 0.78, 0], [0.5, 0.78, 0], 'steel', 0.02, 1.3); for (const k of [-0.5, 0.5]) b.seg([k, -0.72, 0], [k, 0.78, 0], 'steel', 0.022, 1.2);
    b.part([0, 0.7, 0], 0.35); lathe(b, [0, 0, 0], [[0.05, 0.66], [0.17, 0.6], [0.23, 0.4], [0.27, 0.1], [0.36, -0.12], [0.45, -0.24], [0.45, -0.3]], (u, y) => (y < -0.2 ? 'gold' : y > 0.2 && y < 0.26 ? 'ink' : 'amber'), { gap: 0.036 }); b.sphere(0, -0.36, 0, 0.09, 'coral', 80, 1.2); return b.root(); },
  trophy() { const b = B(); b.part([0, 0, 0], 0.3); lathe(b, [0, 0, 0], [[0.46, 0.7], [0.44, 0.45], [0.34, 0.2], [0.14, 0.04], [0.07, -0.05], [0.07, -0.3], [0.2, -0.42], [0.3, -0.45]], (u, y) => (y > 0.64 ? 'white' : 'gold'), { gap: 0.036 });
    for (const k of [-1, 1]) for (let i = 0; i <= 30; i++) { const a = -1.2 + i / 30 * 2.7; for (const w of [0, 0.03]) b.pt(k * (0.42 + cos(a) * (0.24 + w)), 0.4 + sin(a) * (0.24 + w), 0, 'amber', 1.3); }
    b.box(-0.3, -0.72, -0.3, 0.3, -0.46, 0.3, 'dark', 1); b.grid(-0.18, -0.52, 0.31, 0.36, 0, 0, 0, -0.12, 0, 12, 4, 'gold', 1); b.light(1); for (let k = 0; k < 5; k++) { const a = PI / 2 + k / 5 * TAU; b.pt(cos(a) * 0.11, 0.42 + sin(a) * 0.11, 0.46, 'white', 2.6); } b.light(0); return b.root(); },
  coin() { const b = B(); b.part([0, 0, 0], 0.7); for (const z of [-0.07, 0.07]) { for (let r = 0.08; r < 0.7; r += 0.055) { const n = round(TAU * r / 0.05); for (let i = 0; i < n; i++) { const a = i / n * TAU; b.pt(cos(a) * r, sin(a) * r, z, 'amber', 0.8); } } for (let i = 0; i < 110; i++) { const a = i / 110 * TAU; b.pt(cos(a) * 0.72, sin(a) * 0.72, z, 'gold', 1.4); }
      b.light(1); for (const [x, y] of [[0.15, 0.15], [-0.15, 0.15], [-0.15, -0.15], [0.15, -0.15]]) for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; b.pt(x + cos(a) * 0.13, y + sin(a) * 0.13, z * 1.3, 'mint', 1.4); } b.light(0).seg([0.04, -0.1, z * 1.3], [0.16, -0.5, z * 1.3], 'mint', 0.02, 1.3); }
    for (let i = 0; i < 90; i++) { const a = i / 90 * TAU; b.pt(cos(a) * 0.72, sin(a) * 0.72, 0, i % 2 ? 'gold' : 'ore', 1.1); } return b.root(); },
  crate() { const b = B(); b.part([0, 0, 0], 0.22); const h = 0.5; for (let y = -h; y <= h + 0.01; y += 0.2) b.box(-h, y, -h, h, y, h, 'ore', 1); b.box(-h, -h, -h, h, h, h, 'amber', 1.4);
    for (const z of [-h, h]) { b.seg([-h, -h, z], [h, h, z], 'amber', 0.022, 1.3); b.seg([z, -h, h], [z, h, -h], 'amber', 0.022, 1.3); } b.light(3).sphere(0, 0.5, 0, 0.3, 'lilac', 200, 1.1, true).light(0); b.part([0, 0, 0], 0.22); b.seg([-h, h, -h], [-h * 0.8, h + 0.42, -h * 1.3], 'ore', 0.02, 1); b.seg([h, h, -h], [h * 0.8, h + 0.42, -h * 1.3], 'ore', 0.02, 1); b.seg([-h * 0.8, h + 0.42, -h * 1.3], [h * 0.8, h + 0.42, -h * 1.3], 'ore', 0.02, 1); return b.root(); },
  duck() { const b = B(); b.part([0, 0, 0], 0.25); const e = (cx, cy, cz, rx, ry, rz, c, n, s = 1) => { for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; b.pt(cx + cos(a) * r * rx, cy + y * ry, cz + sin(a) * r * rz, c, s); } };
    e(-0.08, -0.36, 0, 0.6, 0.3, 0.4, 'amber', 900); e(0.3, 0.2, 0, 0.13, 0.16, 0.13, 'amber', 60); e(0.34, 0.46, 0, 0.29, 0.28, 0.27, 'amber', 420); e(0.66, 0.36, 0, 0.16, 0.05, 0.13, 'coral', 130, 1.2); e(-0.7, -0.24, 0, 0.1, 0.1, 0.09, 'amber', 50); for (const z of [-1, 1]) { e(0.48, 0.5, z * 0.18, 0.045, 0.06, 0.04, 'dark', 40, 1.5); b.pt(0.52, 0.53, z * 0.22, 'white', 2); e(-0.14, -0.32, z * 0.38, 0.28, 0.15, 0.06, 'gold', 150); } return b.root(); },
  die() { const b = B(), h = 0.52; b.part([0, 0, 0], 0.3); b.box(-h, -h, -h, h, h, h, 'ink', 1.4); const PIPS = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, 1], [-1, 1], [1, -1]], 5: [[-1, -1], [1, 1], [-1, 1], [1, -1], [0, 0]], 6: [[-1, -1], [1, 1], [-1, 1], [1, -1], [-1, 0], [1, 0]] };
    const face = (put, n) => { for (let i = -7; i <= 7; i++) for (let j = -7; j <= 7; j++) put(i / 7.6 * h, j / 7.6 * h, 'soft', 0.55); for (const [u, v] of PIPS[n]) for (let q = 0; q < 14; q++) { const a = q * 2.4, r = 0.075 * Math.sqrt(q / 13); put(u * 0.28 + cos(a) * r, v * 0.28 + sin(a) * r, n === 1 ? 'coral' : 'rose', 1.8); } };
    face((u, v, c, s) => b.pt(u, h, v, c, s), 5); face((u, v, c, s) => b.pt(u, -h, v, c, s), 2); face((u, v, c, s) => b.pt(u, v, h, c, s), 6); face((u, v, c, s) => b.pt(u, v, -h, c, s), 1); face((u, v, c, s) => b.pt(h, u, v, c, s), 3); face((u, v, c, s) => b.pt(-h, u, v, c, s), 4); return b.root(); },
  disco() { const b = B(), C = ['steel', 'ink', 'sky', 'rose', 'lilac', 'mint', 'steel', 'amber']; b.seg([0, 0.6, 0], [0, 0.98, 0], 'steel', 0.02, 1.2); b.part([0, 0, 0], 0.35); let k = 0; for (let i = 1; i < 20; i++) { const a = i / 20 * PI, r = sin(a) * 0.6, n = round(TAU * r / 0.095); for (let q = 0; q < n; q++, k++) { b.light(k % 3 ? 0 : 1); const u = q / n * TAU; b.pt(cos(u) * r, cos(a) * 0.6, sin(u) * r, C[(k * 5 + i) % 8], k % 3 ? 1.7 : 2.4); } } b.light(3);
    for (let q = 0; q < 8; q++) { const u = q / 8 * TAU, y = (q % 3 - 1) * 0.35; for (let i = 0; i < 12; i++) b.pt(cos(u) * (0.66 + i * 0.035), y * (1 + i * 0.05), sin(u) * (0.66 + i * 0.035), ['rose', 'sky', 'mint', 'amber'][q % 4], 1.3 - i * 0.08); } b.light(0); return b.root(); },
  doughnut() { const b = B(), R = 0.52, r = 0.24; b.part([0, 0, 0], 0.2); for (let i = 0; i < 84; i++) for (let j = 0; j < 26; j++) { const u = i / 84 * TAU, v = (j + (i % 2) / 2) / 26 * TAU, y = sin(v) * r, ice = y > 0.02 + 0.05 * sin(u * 9); b.pt(cos(u) * (R + cos(v) * r), y, sin(u) * (R + cos(v) * r), ice ? 'rose' : 'ore', 0.95); }
    for (let i = 0; i < 70; i++) { const u = i * 2.39996, v = PI / 2 + ((i * 0.618) % 1 - 0.5) * 1.9, q = r + 0.03, a = i * 1.7; for (const d of [-0.018, 0, 0.018]) b.pt(cos(u) * (R + cos(v) * q) + cos(a) * d, sin(v) * q, sin(u) * (R + cos(v) * q) + sin(a) * d, ['mint', 'sky', 'amber', 'ink'][i % 4], 1.5); } b.root().part([0, 0, 0], 0.1); for (let i = 0; i < 130; i++) { const u = i / 130 * TAU; b.pt(cos(u) * 0.98, 0, sin(u) * 0.98, i % 5 ? 'gold' : 'white', i % 5 ? 0.9 : 1.8); } return b.root(); },
  balloon() { const b = B(); b.part([0, 0, 0], 0.2); lathe(b, [0, 0, 0], [[0.02, 0.86], [0.3, 0.8], [0.5, 0.6], [0.56, 0.34], [0.48, 0.06], [0.3, -0.2], [0.14, -0.36]], stripes(12, 'rose', 'amber', 'sky'), { gap: 0.045, s: 1 }); for (const [x, z] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) b.seg([x * 0.1, -0.36, z * 0.1], [x * 0.1, -0.66, z * 0.1], 'steel', 0.03, 0.7); b.box(-0.12, -0.84, -0.12, 0.12, -0.66, 0.12, 'ore', 1.3); b.light(3).sphere(0, -0.42, 0, 0.05, 'coral', 24, 1.6).light(0); return b.root(); },
  lolly() { const b = B(); b.part([0, 0, 0], 0.35); for (const z of [-0.06, 0.06]) for (let r = 0.03; r < 0.52; r += 0.036) { const n = max(5, round(TAU * r / 0.038)); for (let i = 0; i < n; i++) { const a = i / n * TAU, k = Math.floor(((a / TAU + r * 1.5) % 1) * 6) % 3; b.pt(cos(a) * r, 0.36 + sin(a) * r, z, ['rose', 'ink', 'lilac'][k], 0.95); } } b.seg([0, -0.16, 0], [0, -0.92, 0], 'ink', 0.018, 1.9); return b.root(); },
  cone() { const b = B(); b.part([0, 0, 0], 0.25); lathe(b, [0, 0, 0], [[0.02, -0.92], [0.34, 0]], (u, y, row) => ((round(u * 24) + row) % 3 ? 'ore' : 'gold'), { gap: 0.045 }); b.sphere(-0.15, 0.14, 0.02, 0.26, 'rose', 330, 1); b.sphere(0.16, 0.16, 0, 0.25, 'mint', 330, 1); b.sphere(0, 0.46, 0, 0.25, 'ink', 330, 1); b.sphere(0, 0.76, 0, 0.07, 'coral', 50, 1.3); return b.root(); },
  carousel() { const b = B(); b.part([0, 0, 0], 0.3); lathe(b, [0, 0, 0], [[0.03, 0.74], [0.68, 0.34], [0.68, 0.24]], stripes(16, 'lilac', 'ink'), { gap: 0.046 }); lathe(b, [0, 0, 0], [[0.7, -0.5], [0.7, -0.42], [0.1, -0.42]], 'hull', { gap: 0.06, s: 0.8 }); lathe(b, [0, 0, 0], [[0.12, 0.3], [0.12, -0.42]], (u, y) => (round(y * 12) % 2 ? 'gold' : 'amber'), { gap: 0.05 });
    for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, x = cos(a) * 0.52, z = sin(a) * 0.52, y = k % 2 ? -0.16 : -0.02, c = ['rose', 'sky', 'mint', 'amber'][k % 4]; b.seg([x, -0.42, z], [x, 0.28, z], 'gold', 0.03, 0.8); for (let i = -4; i <= 4; i++) { b.pt(x - sin(a) * i * 0.028, y, z + cos(a) * i * 0.028, c, 1.7); if (i === 4) { b.pt(x - sin(a) * 0.13, y + 0.07, z + cos(a) * 0.13, c, 2); } if (Math.abs(i) === 3) for (const d of [0.05, 0.1]) b.pt(x - sin(a) * i * 0.028, y - d, z + cos(a) * i * 0.028, c, 1.1); } } bulbs(b, 0.7, 0.21, 28); return b.root(); },
};
for (const [k, c] of [['blue', 'dot'], ['mint', 'mint'], ['red', 'coral']]) M[`gate-${k}`] = () => { const b = B(); hoop(b, 0.66, 0.07, c, 170); b.part([0, 0, 0], 0.5, 'z').light(3); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; for (let i = 0; i < 22; i++) { const q = a + i * 0.05; b.pt(cos(q) * 0.52, sin(q) * 0.52, 0, c, 2.2 - i * 0.07); } } b.light(0).root(); for (let q = 0; q < 3; q++) for (const k of [-1, 1]) b.seg([k * 0.16, -0.08 + q * 0.1 - 0.1, 0.12 * q], [0, 0.02 + q * 0.1 - 0.1, 0.12 * q], c, 0.02, 1.4); return bulbs(b, 0.86, 0, 26, ['ink', c]); };

export const FAIR_THINGS = Object.freeze(Object.keys(M));
addModels(Object.fromEntries(FAIR_THINGS.map((k) => [`fair-${k}`, M[k]])));

export const fairSpot = hallSpot;   // as far from the sun and as large as a Wing's hall

export function drawFair(ctx, g, { S, z, t, W, H, name = '' }) {
  if (!g.toy || !g.sys) return; const s = fairSpot(g), [sx, sy] = S(s.x, s.y), r = s.r * z; if (sx < -r * 2 || sy < -r * 2 || sx > W + r * 2 || sy > H + r * 2) return;
  if (r > 12) { const w = r * 2.7; ctx.save(); ctx.translate(sx - w / 2, sy - w / 2); drawStruct(ctx, structModel(`fair-${g.toy}`), w, w, t, { yaw: g.hub ? t * 0.12 : 0.5, pitch: 0.42, zoom: 0.95, step: r > 110 ? 1 : r > 50 ? 2 : 3, dot: max(0.8, w / 330) }); ctx.restore(); }
  if (g.hub || r <= 12) { const pts = []; const n = max(14, min(90, round(TAU * r / 14))); for (let i = 0; i < n; i++) { const a = i / n * TAU; pts.push([sx + cos(a) * r * 1.3, sy + sin(a) * r * 1.3]); } drawBulbs((x, y, q, c, a) => { ctx.globalAlpha = a; ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, q, 0, TAU); ctx.fill(); }, pts, t, max(1.2, r / 90)); }
  if (name && g.hub) { ctx.globalAlpha = 1; ctx.font = `400 ${round(max(11, min(18, r * 0.14)))}px ${BRAND.font.display}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = BRAND.color['dot-soft']; ctx.fillText(name, sx, sy + r * 1.3 + 18); }
  ctx.globalAlpha = 1;
}

export function fairDots(thing, t, put, step = 1) {
  const m = structModel(`fair-${thing}`), turn = m.parts.map((p) => ({ ...p, u: cos(p.spin * t), v: sin(p.spin * t) }));
  for (let i = 0; i < m.n; i += step) { let x = m.x[i], y = m.y[i], q = m.z[i]; const p = turn[m.p[i]], L = m.l[i];
    if (p.spin) { const a = x - p.c[0], b = y - p.c[1], c = q - p.c[2]; if (p.axis === 'z') { x = p.c[0] + a * p.u - b * p.v; y = p.c[1] + a * p.v + b * p.u; } else { x = p.c[0] + a * p.u - c * p.v; q = p.c[2] + a * p.v + c * p.u; } }
    put(x, y, q, m.c[i], m.s[i], L === 1 ? 0.5 + 0.5 * sin(t * 4 + m.h[i] * 20) : L === 3 ? 0.7 + 0.3 * sin(t * 3 + m.h[i] * 6) : 0.8); }
}

const LIGHTS = ['mood-amber', 'mood-rose', 'mood-sky', 'mood-mint'].map((k) => BRAND.color[k]);
export function drawBulbs(dot, pts, t, r = 1.6, a = 1) { const n = pts.length, run = Math.floor(t * 3); for (let i = 0; i < n; i++) dot(pts[i][0], pts[i][1], r * (0.8 + 0.4 * (((i - run) % 4 + 4) % 4 === 0)), LIGHTS[i % 4], a * (((i - run) % 4 + 4) % 4 === 0 ? 1 : 0.45)); }
