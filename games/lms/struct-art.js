// Last Man Standing: the structures as 3D models of dots, for the 🏗 page (docs/lms/built.md;
// Phex: "quality on level of the core bosses"): flat arrays of points (x, y, z, colour, size,
// part, kind of light) and parts that turn (a turret's head, a station's ring, a drill's bit).
// Drawn in perspective, nearer dots brighter, lights that blink, sweep or pulse.
//
//   structModel(kind)                        the model of a kind of STRUCT (made once, kept)
//   drawStruct(g, model, w, h, t, view)       draws it filling w x h; view below
//   drawStructPic(g, model, key, x, y, w, t, view, alpha)   the same, kept as a picture (map copies)
//   STRUCT_MODELS                            the kinds that have a model
//   addModels({ key: () => builder }), dotBuilder   more models the same way (rift-art.js)
//   finishModel(builder)                     a builder's points as a model, not kept (hall-art.js)
//
// Art: its own colours and light (brand.md: art keeps its own); the team ring takes view.team.
import { H, TAU } from '../../src/core/paint2d.js';

const PAL = {
  steel: [150, 170, 210], hull: [95, 115, 160], dark: [60, 75, 115], ink: [234, 240, 255],
  dot: [64, 140, 255], soft: [143, 186, 255], sky: [79, 209, 255], amber: [255, 209, 102],
  coral: [255, 123, 84], rose: [255, 79, 163], mint: [94, 240, 160], lilac: [179, 136, 235],
  peri: [123, 140, 255], grey: [110, 118, 140], ore: [255, 190, 90], team: [94, 240, 160],
  gold: [255, 222, 140], white: [255, 255, 255],   // the Wings' halls (hall-art.js)
};
export const ART_PAL = PAL;   // the art's colours as [r, g, b] (hall-view.js swatches)
const NAMES = Object.keys(PAL);
const CI = Object.fromEntries(NAMES.map((n, i) => [n, i]));
// sprites: a soft dot per colour, drawn once
const SPR = {};
function sprite(ci, team) {
  const rgb = ci === CI.team && team ? team : PAL[NAMES[ci]], key = rgb.join();
  if (SPR[key]) return SPR[key];
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'), [r, gg, b] = rgb;
  const q = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  q.addColorStop(0, `rgba(255,255,255,1)`); q.addColorStop(0.18, `rgba(${r},${gg},${b},1)`);
  q.addColorStop(0.45, `rgba(${r},${gg},${b},0.35)`); q.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  g.fillStyle = q; g.fillRect(0, 0, 32, 32);
  return (SPR[key] = c);
}
// ---- a builder of points ----
function B() {
  const P = []; let part = 0, light = 0;
  const b = {
    P, parts: [{ c: [0, 0, 0], spin: 0, axis: 'y' }],
    part(c = [0, 0, 0], spin = 0, axis = 'y', extra = {}) { b.parts.push({ c, spin, axis, ...extra }); part = b.parts.length - 1; return b; },
    root() { part = 0; return b; },
    light(k) { light = k; return b; },   // 0 steady, 1 blink, 2 sweep, 3 pulse, 4 build (appears over time)
    pt(x, y, z, col, s = 1) { P.push(x, y, z, CI[col] ?? 0, s, part, light); return b; },
    seg(a, c, col, step = 0.018, s = 1) { const d = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]), n = Math.max(1, Math.ceil(d / step)); for (let i = 0; i <= n; i++) { const f = i / n; b.pt(a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, a[2] + (c[2] - a[2]) * f, col, s); } return b; },
    ring(cx, cy, cz, r, col, n = 0, s = 1, tilt = 0, ax = 'y') { n = n || Math.ceil(TAU * r / 0.018); for (let i = 0; i < n; i++) { const a = i / n * TAU; let x = Math.cos(a) * r, y = 0, z = Math.sin(a) * r; if (ax === 'z') { y = z; z = 0; } else if (ax === 'x') { y = x; x = 0; } if (tilt) { const yy = y * Math.cos(tilt) - z * Math.sin(tilt); z = y * Math.sin(tilt) + z * Math.cos(tilt); y = yy; } b.pt(cx + x, cy + y, cz + z, col, s); } return b; },
    poly(cx, cy, cz, r, sides, col, rot = 0, s = 1) { const v = []; for (let i = 0; i < sides; i++) { const a = i / sides * TAU + rot; v.push([cx + Math.cos(a) * r, cy, cz + Math.sin(a) * r]); } for (let i = 0; i < sides; i++) b.seg(v[i], v[(i + 1) % sides], col, 0.018, s); return v; },
    prism(cx, y0, y1, cz, r, sides, col, rot = 0, r1 = r, rungs = 0) { const a = b.poly(cx, y0, cz, r, sides, col, rot), c = b.poly(cx, y1, cz, r1, sides, col, rot); for (let i = 0; i < sides; i++) b.seg(a[i], c[i], col); for (let k = 1; k <= rungs; k++) { const f = k / (rungs + 1); b.poly(cx, y0 + (y1 - y0) * f, cz, r + (r1 - r) * f, sides, col, rot, 0.7); } return b; },
    box(x0, y0, z0, x1, y1, z1, col, s = 1, fill = 0) { const v = [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], [x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1]]; [[0, 1], [1, 2], [2, 3], [3, 0], [4, 5], [5, 6], [6, 7], [7, 4], [0, 4], [1, 5], [2, 6], [3, 7]].forEach(([i, j]) => b.seg(v[i], v[j], col, 0.018, s)); if (fill) { const n = Math.ceil((x1 - x0) / fill), m = Math.ceil((y1 - y0) / fill); for (let i = 1; i < n; i++) for (let j = 1; j < m; j++) { b.pt(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * j / m, z1, col, 0.55); b.pt(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * j / m, z0, col, 0.55); } } return b; },
    sphere(cx, cy, cz, r, col, n = 400, s = 1, half = false) { for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2; if (half && y < 0) continue; const rr = Math.sqrt(1 - y * y), a = i * 2.39996; b.pt(cx + Math.cos(a) * rr * r, cy + y * r, cz + Math.sin(a) * rr * r, col, s); } return b; },
    torus(cx, cy, cz, R, r, col, nu = 90, nv = 10, s = 0.8) { for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const u = i / nu * TAU, v = j / nv * TAU; b.pt(cx + Math.cos(u) * (R + r * Math.cos(v)), cy + r * Math.sin(v), cz + Math.sin(u) * (R + r * Math.cos(v)), col, s); } return b; },
    lattice(x, z, y0, y1, w0, w1, col, rungs = 8) { const c = (y, w) => [[x - w, y, z - w], [x + w, y, z - w], [x + w, y, z + w], [x - w, y, z + w]]; const a = c(y0, w0), t = c(y1, w1); for (let i = 0; i < 4; i++) b.seg(a[i], t[i], col); for (let k = 0; k <= rungs; k++) { const f = k / rungs, y = y0 + (y1 - y0) * f, w = w0 + (w1 - w0) * f, q = c(y, w); for (let i = 0; i < 4; i++) b.seg(q[i], q[(i + 1) % 4], col, 0.02, 0.7); if (k < rungs) { const f2 = (k + 1) / rungs, q2 = c(y0 + (y1 - y0) * f2, w0 + (w1 - w0) * f2); for (let i = 0; i < 4; i++) b.seg(q[i], q2[(i + 1) % 4], col, 0.025, 0.55); } } return b; },
    grid(x0, y0, z0, ux, uy, uz, vx, vy, vz, nu, nv, col, s = 0.8) { for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const f = i / nu, g = j / nv; b.pt(x0 + ux * f + vx * g, y0 + uy * f + vy * g, z0 + uz * f + vz * g, col, s); } return b; },
  };
  return b;
}
// ---- the twelve ----
const M = {};
M.station = () => { const b = B();
  b.prism(0, -0.35, 0.35, 0, 0.2, 6, 'hull', 0, 0.2, 5); b.prism(0, 0.35, 0.55, 0, 0.2, 6, 'steel', 0, 0.08, 1); b.prism(0, -0.55, -0.35, 0, 0.08, 6, 'steel', 0, 0.2, 1);
  b.sphere(0, 0, 0, 0.12, 'sky', 160, 1.2);
  b.light(1).seg([0, 0.55, 0], [0, 0.85, 0], 'steel').pt(0, 0.88, 0, 'team', 3).light(0);
  b.part([0, 0, 0], 0.25).torus(0, 0, 0, 0.78, 0.05, 'steel', 160, 8, 0.7).ring(0, 0, 0, 0.74, 'hull', 0, 0.6);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.seg([Math.cos(a) * 0.2, 0, Math.sin(a) * 0.2], [Math.cos(a) * 0.74, 0, Math.sin(a) * 0.74], 'steel', 0.02, 0.7); }
  b.light(1); for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; b.pt(Math.cos(a) * 0.84, 0.03, Math.sin(a) * 0.84, k % 2 ? 'amber' : 'team', 1.8); } b.light(0);
  b.part([0, 0, 0], -0.12); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; const x = Math.cos(a) * 0.36, z = Math.sin(a) * 0.36; b.seg([Math.cos(a) * 0.2, -0.2, Math.sin(a) * 0.2], [x, -0.42, z], 'steel'); b.box(x - 0.06, -0.5, z - 0.04, x + 0.06, -0.42, z + 0.04, 'soft', 0.8); }
  return b; };
M.solar = () => { const b = B();
  b.lattice(0, 0, -0.85, 0.1, 0.06, 0.04, 'steel', 9); b.sphere(0, 0.12, 0, 0.07, 'amber', 80, 1.2);
  b.part([0, 0.12, 0], 0.1).light(2);
  for (const k of [-1, 1]) for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) { const x0 = k * (0.12 + c * 0.14), x1 = x0 + k * 0.12, y0 = 0.12 - 0.3 + r * 0.15, y1 = y0 + 0.13; b.light(0).seg([x0, y0, 0], [x1, y0, 0], 'soft', 0.02, 0.6).seg([x0, y1, 0], [x1, y1, 0], 'soft', 0.02, 0.6).seg([x0, y0, 0], [x0, y1, 0], 'soft', 0.02, 0.6).light(2); for (let i = 1; i < 5; i++) for (let j = 1; j < 5; j++) b.pt(x0 + (x1 - x0) * i / 5, y0 + (y1 - y0) * j / 5, 0, 'sky', 0.75); }
  b.light(0).seg([-1, 0.12, 0], [1, 0.12, 0], 'steel', 0.015, 1.1);
  return b; };
M.reactor = () => { const b = B();
  b.prism(0, -0.75, -0.6, 0, 0.62, 8, 'hull', 0, 0.62, 0);
  b.torus(0, -0.15, 0, 0.45, 0.17, 'hull', 70, 12, 0.55);
  for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; b.ring(Math.cos(a) * 0.45, -0.15, Math.sin(a) * 0.45, 0.21, 'steel', 40, 0.8, 0, 'z'); }
  b.prism(0, -0.6, 0.55, 0, 0.09, 8, 'steel', 0, 0.06, 6);
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.4; b.sphere(Math.cos(a) * 0.78, -0.45, Math.sin(a) * 0.78, 0.13, 'lilac', 110, 0.8); b.seg([Math.cos(a) * 0.66, -0.45, Math.sin(a) * 0.66], [Math.cos(a) * 0.5, -0.2, Math.sin(a) * 0.5], 'steel'); }
  b.part([0, -0.15, 0], 1.6).light(3); for (let i = 0; i < 320; i++) { const u = i / 320 * TAU, v = H(i) * TAU, r = 0.08 * H(i + 7); b.pt(Math.cos(u) * (0.45 + r * Math.cos(v)), -0.15 + r * Math.sin(v), Math.sin(u) * (0.45 + r * Math.cos(v)), i % 5 ? 'coral' : 'amber', 1.1); }
  b.root().light(3).sphere(0, 0.6, 0, 0.07, 'coral', 60, 1.4);
  return b; };
M.turret = () => { const b = B();
  b.prism(0, -0.75, -0.55, 0, 0.6, 6, 'hull', 0, 0.5, 1); b.prism(0, -0.55, -0.35, 0, 0.5, 6, 'steel', 0, 0.3, 1);
  b.light(1); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.pt(Math.cos(a) * 0.6, -0.75, Math.sin(a) * 0.6, 'rose', 2); } b.light(0);
  b.part([0, 0, 0], 0, 'y', { track: 1 });
  b.box(-0.28, -0.35, -0.24, 0.28, 0.05, 0.24, 'steel', 1, 0.06); b.box(-0.2, 0.05, -0.18, 0.18, 0.18, 0.18, 'hull');
  for (const z of [-0.1, 0.1]) { b.prism(0, 0, 0, z, 0, 3, 'ink'); for (let i = 0; i <= 60; i++) { const x = 0.28 + i / 60 * 0.85; b.ring(x, -0.12 + (x - 0.28) * 0.4, z, 0.04, 'ink', 10, 0.7, 0, 'x'); } b.ring(1.13, 0.22, z, 0.06, 'rose', 14, 1.1, 0, 'x'); }
  b.light(3).pt(1.2, 0.25, -0.1, 'amber', 4).pt(1.2, 0.25, 0.1, 'amber', 4).light(0);
  b.seg([-0.15, 0.18, 0], [-0.15, 0.4, 0], 'steel'); b.ring(-0.15, 0.45, 0, 0.14, 'sky', 40, 0.8, 0.9);
  return b; };
M.drill = () => { const b = B();
  for (let i = 0; i < 900; i++) { const y = 1 - (i + 0.5) / 900 * 2, rr = Math.sqrt(1 - y * y), a = i * 2.39996, n = 0.85 + 0.25 * H(Math.floor(a * 3) + Math.floor(y * 5) * 9); if (y > 0.2) continue; b.pt(Math.cos(a) * rr * 0.75 * n, -0.75 + y * 0.35 * n, Math.sin(a) * rr * 0.75 * n, H(i) > 0.82 ? 'ore' : 'grey', H(i) > 0.82 ? 1.4 : 0.8); }
  b.box(-0.4, -0.66, -0.4, 0.4, -0.58, 0.4, 'steel', 1);
  b.lattice(0, 0, -0.58, 0.75, 0.28, 0.05, 'steel', 10);
  b.light(1).pt(0, 0.8, 0, 'amber', 3).light(0);
  b.box(0.3, -0.58, 0.15, 0.55, -0.25, 0.38, 'hull', 0.8, 0.07);
  b.part([0, 0, 0], 4).light(0); for (let i = 0; i < 240; i++) { const f = i / 240, a = f * 18; b.pt(Math.cos(a) * 0.09 * (1 - f * 0.7), -0.45 - f * 0.45, Math.sin(a) * 0.09 * (1 - f * 0.7), 'amber', 1); }
  b.part([0, 0, 0], 0.9).light(0); const dx = 0.85; b.box(dx - 0.08, 0.05, -0.05, dx + 0.08, 0.13, 0.05, 'hull', 0.9); b.light(1).pt(dx, 0.02, 0, 'ore', 2.2).light(0); b.ring(dx, 0.15, 0, 0.1, 'soft', 20, 0.6);
  return b; };
M.portal = () => { const b = B();
  b.part([0, 0, 0], 0.15, 'z');
  for (let k = 0; k < 16; k++) { const a0 = k / 16 * TAU + 0.03, a1 = (k + 1) / 16 * TAU - 0.03; for (const r of [0.72, 0.86]) for (let i = 0; i <= 12; i++) { const a = a0 + (a1 - a0) * i / 12; b.pt(Math.cos(a) * r, Math.sin(a) * r, 0.06, 'steel', 0.8).pt(Math.cos(a) * r, Math.sin(a) * r, -0.06, 'steel', 0.8); } for (const z of [0.06, -0.06]) b.seg([Math.cos(a0) * 0.72, Math.sin(a0) * 0.72, z], [Math.cos(a0) * 0.86, Math.sin(a0) * 0.86, z], 'steel', 0.02, 0.7); b.light(1).pt(Math.cos(a0 + 0.2) * 0.79, Math.sin(a0 + 0.2) * 0.79, 0.08, 'lilac', 2.2).light(0); }
  b.part([0, 0, 0], 1.4, 'z').light(3); for (let i = 0; i < 700; i++) { const f = Math.sqrt(i / 700), a = i * 0.21 + f * 8; b.pt(Math.cos(a) * 0.68 * f, Math.sin(a) * 0.68 * f, (H(i) - 0.5) * 0.06, f < 0.25 ? 'ink' : f < 0.6 ? 'lilac' : 'peri', 0.9 + (1 - f)); }
  b.root(); b.seg([-0.5, -0.95, 0], [0, -0.86, 0], 'steel').seg([0.5, -0.95, 0], [0, -0.86, 0], 'steel'); b.box(-0.55, -1, -0.15, 0.55, -0.95, 0.15, 'hull');
  return b; };
M.shipyard = () => { const b = B();
  b.box(-0.95, -0.7, -0.4, 0.95, 0.45, 0.4, 'hull', 0.9);
  for (let k = -3; k <= 3; k++) { const x = k * 0.3; b.seg([x, -0.7, -0.4], [x, 0.45, -0.4], 'hull', 0.025, 0.7).seg([x, -0.7, 0.4], [x, 0.45, 0.4], 'hull', 0.025, 0.7).seg([x, 0.45, -0.4], [x, 0.45, 0.4], 'hull', 0.025, 0.7); }
  for (let k = -3; k < 3; k++) { const x = k * 0.3; b.seg([x, -0.7, -0.4], [x + 0.3, 0.45, -0.4], 'dark', 0.03, 0.5); }
  b.light(4); for (let i = 0; i < 2200; i++) { const u = H(i), v = H(i + 99) * TAU, x = -0.7 + u * 1.4, r = 0.2 * Math.sin(Math.min(1, (1 - u) * 1.6 + 0.1) * Math.PI / 2) * (u < 0.15 ? u / 0.15 : 1); b.pt(x, -0.15 + Math.sin(v) * r * 0.75, Math.cos(v) * r * 1.3, i % 9 ? 'mint' : 'ink', 1); }
  b.light(0); for (let i = 0; i <= 40; i++) { const x = -0.7 + i / 40 * 1.4; b.ring(x, -0.15, 0, 0.005 + 0.25 * Math.sin(Math.min(1, (1 - i / 40) * 1.6 + 0.1) * Math.PI / 2) * Math.min(1, i / 6), 'steel', 0, 0.45, Math.PI / 2, 'x'); }
  b.light(0).part([0, 0, 0], 0, 'y', { slide: 1 }); b.box(-0.08, 0.45, -0.42, 0.08, 0.55, 0.42, 'amber', 1); b.seg([0, 0.45, 0], [0, 0.12, 0], 'soft'); b.light(3).pt(0, 0.08, 0, 'amber', 4).light(0);
  return b; };
M.anchor = () => { const b = B();
  b.prism(0, -0.85, -0.7, 0, 0.45, 8, 'hull', 0, 0.38, 1);
  const top = [0, 0.95, 0]; for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + 0.4; b.seg([Math.cos(a) * 0.3, -0.7, Math.sin(a) * 0.3], [Math.cos(a) * 0.12, 0.1, Math.sin(a) * 0.12], 'steel', 0.016, 1.1).seg([Math.cos(a) * 0.12, 0.1, Math.sin(a) * 0.12], top, 'steel', 0.016, 1.1); }
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.sphere(Math.cos(a) * 0.55, -0.78, Math.sin(a) * 0.55, 0.06, 'sky', 30, 1); }
  b.part([0, 0, 0], 0.7); for (const y of [-0.3, 0.15, 0.55]) b.ring(0, y, 0, 0.32 - y * 0.15, 'sky', 0, 0.8, 0.2);
  b.root().light(3).sphere(0, 0.98, 0, 0.06, 'ink', 50, 1.6);
  b.part([0, 0, 0], 0, 'y', { wave: 1 }).light(2); for (let i = 0; i < 40; i++) for (let j = 0; j < 22; j++) b.pt(-1 + i / 39 * 2, -0.75 + j / 21 * 1.6, -0.55, j % 2 ? 'peri' : 'sky', 0.7);
  return b; };
M.gateway = () => { const b = B();
  const N = 20; for (let k = 0; k < N; k++) { const a = k / N * TAU, c = Math.cos(a), s = Math.sin(a), r = 0.82, w = 0.1;
    const col = k / N < 0.62 ? 'team' : 'grey'; b.light(k / N < 0.62 ? 0 : 0);
    const pts = [[-w, -w * 1.4], [w, -w * 1.4], [w, w * 1.4], [-w, w * 1.4]].map(([dr, dz]) => [c * (r + dr), s * (r + dr), dz]);
    const t2 = pts.map(([x, y, z]) => { const a2 = a + 0.26; return [Math.cos(a2) * Math.hypot(x, y), Math.sin(a2) * Math.hypot(x, y), z]; });
    for (let i = 0; i < 4; i++) { b.seg(pts[i], pts[(i + 1) % 4], k / N < 0.62 ? 'steel' : 'grey', 0.018, 0.8); b.seg(pts[i], t2[i], k / N < 0.62 ? 'steel' : 'grey', 0.018, 0.8); }
    b.light(1).pt(c * 0.82, s * 0.82, 0.16, col === 'team' ? 'lilac' : 'grey', col === 'team' ? 2 : 0.8).light(0);
    for (let g = 0; g < 4; g++) b.pt(c * (0.76 + g * 0.04), s * (0.76 + g * 0.04), 0.15, col === 'team' ? 'team' : 'grey', 0.9); }
  b.part([0, 0, 0], -0.9, 'z').light(3); for (let i = 0; i < 800; i++) { const f = Math.sqrt(i / 800), a = i * 0.19 - f * 10; b.pt(Math.cos(a) * 0.68 * f, Math.sin(a) * 0.68 * f, (H(i) - 0.5) * 0.12, f < 0.3 ? 'ink' : f < 0.65 ? 'rose' : 'lilac', 0.8 + (1 - f) * 1.2); }
  b.root().light(0); b.prism(0, -1.05, -0.92, 0, 0.5, 6, 'hull', 0, 0.42, 0);
  return b; };
M.forge = () => { const b = B();
  [[0.85, -1, -0.82], [0.65, -0.82, -0.64], [0.45, -0.64, -0.46]].forEach(([w, y0, y1]) => b.box(-w, y0, -w, w, y1, w, 'hull', 0.9, 0.12));
  for (let k = 0; k < 4; k++) { const a = k / 4 * TAU + Math.PI / 4; b.seg([Math.cos(a) * 0.55, -0.46, Math.sin(a) * 0.55], [Math.cos(a) * 0.32, 0.2, Math.sin(a) * 0.32], 'steel', 0.016, 1).light(1).pt(Math.cos(a) * 0.32, 0.22, Math.sin(a) * 0.32, 'rose', 2.4).light(0); }
  b.light(3).sphere(0, 0.05, 0, 0.2, 'rose', 260, 1.2).sphere(0, 0.05, 0, 0.08, 'ink', 60, 1.6).light(0);
  b.part([0, 0.05, 0], 1.2).ring(0, 0.05, 0, 0.34, 'rose', 70, 0.9, 1.1).part([0, 0.05, 0], -0.9).ring(0, 0.05, 0, 0.42, 'coral', 80, 0.8, -0.7).part([0, 0.05, 0], 0.6).ring(0, 0.05, 0, 0.5, 'lilac', 90, 0.7, 0.2);
  return b; };
M.beacon = () => { const b = B();
  b.prism(0, -1, -0.85, 0, 0.4, 4, 'hull', Math.PI / 4, 0.36, 0);
  b.prism(0, -0.85, 0.45, 0, 0.2, 4, 'steel', Math.PI / 4, 0.1, 7);
  b.root().light(1); for (let k = 0; k < 8; k++) b.pt(0.17 - k * 0.012, -0.7 + k * 0.15, 0, 'amber', 1.6); b.light(0);
  b.part([0, 0.65, 0], 0.9); const tp = [0, 0.95, 0], bt = [0, 0.4, 0]; const eq = [0, 1, 2, 3].map((k) => [Math.cos(k / 4 * TAU) * 0.2, 0.65, Math.sin(k / 4 * TAU) * 0.2]);
  eq.forEach((p, i) => { b.seg(p, tp, 'amber', 0.015, 1).seg(p, bt, 'amber', 0.015, 1).seg(p, eq[(i + 1) % 4], 'amber', 0.015, 1); });
  b.light(2); for (let i = 0; i < 500; i++) { const f = H(i), r = f * 0.18 * H(i + 3); const a = H(i + 5) * TAU; b.pt(0.2 + f * 1.4, 0.65 + Math.cos(a) * r, Math.sin(a) * r, 'amber', 1.2 * (1 - f) + 0.4); }
  b.root().light(3).sphere(0, 0.65, 0, 0.07, 'ink', 50, 1.6);
  return b; };
M.bastion = () => { const b = B();
  b.prism(0, -1, -0.7, 0, 0.92, 8, 'hull', Math.PI / 8, 0.85, 2);
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU + Math.PI / 8; b.prism(Math.cos(a) * 0.85, -1, -0.55, Math.sin(a) * 0.85, 0.08, 6, 'steel', 0, 0.08, 1); }
  b.light(3).sphere(0, -0.7, 0, 0.78, 'mint', 1000, 0.6, true).light(0);
  for (const k of [0, 1]) { const a = k * Math.PI; const x = Math.cos(a) * 0.35, z = Math.sin(a) * 0.35; b.part([x, -0.45, z], 0.35 * (k ? 1 : -1)); b.prism(x, -0.7, -0.45, z, 0.16, 6, 'steel', 0, 0.12, 1); for (const o of [-0.05, 0.05]) for (let i = 0; i <= 40; i++) { const f = i / 40; b.pt(x + f * 0.55 * (k ? -1 : 1), -0.45 + f * 0.35, z + o, 'ink', 1); } }
  return b; };
// the suppression network (docs/lms/planets.md, from the planet mock): six lattice pylons on hex feet round a caged
// core, running arcs of dots between their crackling tips, three turning rings holding the guard
M.network = () => { const b = B();
  const tips = [];
  for (let k = 0; k < 6; k++) {
    const a = k / 6 * TAU, x = Math.cos(a) * 0.72, z = Math.sin(a) * 0.72;
    b.root().light(0).prism(x, -0.95, -0.85, z, 0.11, 6, 'hull', 0, 0.09, 0);
    b.lattice(x, z, -0.85, 0.35, 0.06, 0.02, 'steel', 9);
    b.light(1).sphere(x, 0.4, z, 0.05, 'soft', 40, 1.3); tips.push([x, 0.4, z]);
  }
  b.light(3); for (let k = 0; k < 6; k++) { const p = tips[k], q = tips[(k + 1) % 6]; for (let i = 0; i <= 24; i++) { const f = i / 24; b.pt(p[0] + (q[0] - p[0]) * f, p[1] + Math.sin(f * Math.PI) * 0.12 + (H(k * 31 + i) - 0.5) * 0.03, p[2] + (q[2] - p[2]) * f, 'dot', 1.1); } }
  b.root().light(3).sphere(0, -0.25, 0, 0.22, 'rose', 220, 1);
  b.part([0, -0.25, 0], 0.7).ring(0, -0.25, 0, 0.36, 'dot', 90, 1, 0.5);
  b.part([0, -0.25, 0], -0.5).ring(0, -0.25, 0, 0.42, 'soft', 100, 0.9, -0.6);
  b.part([0, -0.25, 0], 0.35).ring(0, -0.25, 0, 0.48, 'dot', 110, 0.9, 1.2);
  b.root().light(0).ring(0, -0.95, 0, 0.9, 'team', 120, 1.2);
  return b; };
// the planet upgrades (planets.md, from the planet mock): a deep mining rig, an orbital dock, a defence grid
M.rig = () => { const b = B();
  b.prism(0, -0.95, -0.85, 0, 0.5, 6, 'hull', 0, 0.45, 0);
  b.lattice(-0.15, 0, -0.85, 0.7, 0.18, 0.04, 'steel', 12);
  b.light(1).pt(-0.15, 0.74, 0, 'amber', 2.4).light(0);
  b.part([-0.15, -0.6, 0], 2.2); for (let i = 0; i < 160; i++) { const f = i / 160, a = f * TAU * 5; b.pt(-0.15 + Math.cos(a) * 0.09 * (1 - f * 0.6), -0.95 + f * 0.6, Math.sin(a) * 0.09 * (1 - f * 0.6), 'ore', 1); }
  b.root().prism(0.5, -0.85, 0.05, 0.1, 0.16, 8, 'steel', 0, 0.16, 5).sphere(0.5, 0.1, 0.1, 0.16, 'sky', 90, 0.9, true);
  b.light(2); for (let i = 0; i <= 30; i++) { const f = i / 30; b.pt(-0.02 + f * 0.36, -0.8 + f * 0.75, 0.05, i % 3 ? 'sky' : 'ink', 1.2); }
  b.light(0).ring(0, -0.95, 0, 0.62, 'team', 90, 1.2);
  return b; };
M.dock = () => { const b = B();
  b.prism(0, -0.95, -0.7, 0, 0.18, 6, 'hull', 0, 0.12, 2).seg([0, -0.7, 0], [0, 0.1, 0], 'steel', 0.02, 1.2);
  b.part([0, 0.1, 0], 0.3).torus(0, 0.1, 0, 0.7, 0.06, 'steel', 150, 8, 0.7);
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; b.seg([0, 0.1, 0], [Math.cos(a) * 0.66, 0.1, Math.sin(a) * 0.66], 'hull', 0.025, 0.8); }
  b.light(1); for (let k = 0; k < 32; k++) { const a = k / 32 * TAU; b.pt(Math.cos(a) * 0.78, 0.12, Math.sin(a) * 0.78, k % 4 ? 'soft' : 'amber', 1.5); }
  b.light(0); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.3; const x = Math.cos(a) * 0.9, z = Math.sin(a) * 0.9; b.box(x - 0.06, 0.06, z - 0.03, x + 0.06, 0.14, z + 0.03, 'sky', 1, 0); }
  b.root().light(0).ring(0, -0.95, 0, 0.5, 'team', 80, 1.2);
  return b; };
M.grid = () => { const b = B();
  b.prism(0, -0.95, -0.75, 0, 0.55, 6, 'hull', 0, 0.5, 1).prism(0, -0.75, -0.35, 0, 0.2, 6, 'steel', 0, 0.16, 3);
  b.part([0, -0.25, 0], 0, 'y', { track: true }).sphere(0, -0.25, 0, 0.2, 'steel', 140, 0.9, true);
  for (const z of [-0.07, 0.07]) b.seg([0.05, -0.2, z], [0.85, -0.1, z], 'steel', 0.015, 1.2).light(1).pt(0.88, -0.1, z, 'rose', 2).light(0);
  b.root().light(2).ring(0, -0.6, 0, 0.42, 'dot', 70, 1, 0.3);
  b.light(0).ring(0, -0.95, 0, 0.62, 'team', 90, 1.2);
  return b; };
// ---- finish a model: typed arrays ----
const cache = {};
// more dot models built the same way (rift-art.js): addModels({ key: () => a builder filled with points })
export const dotBuilder = B;
export function addModels(makers) { for (const k in makers) if (!M[k]) M[k] = makers[k]; }
export function structModel(kind) {
  if (cache[kind]) return cache[kind];
  return (cache[kind] = finishModel(M[kind]()));
}
// a builder's points as a model (typed arrays), not kept: the halls are made from recipes (hall-art.js)
export function finishModel(b) {
  const n = b.P.length / 7, P = b.P;
  const m = { n, x: new Float32Array(n), y: new Float32Array(n), z: new Float32Array(n), c: new Uint8Array(n), s: new Float32Array(n), p: new Uint8Array(n), l: new Uint8Array(n), h: new Float32Array(n), parts: b.parts };
  for (let i = 0; i < n; i++) { m.x[i] = P[i * 7]; m.y[i] = P[i * 7 + 1]; m.z[i] = P[i * 7 + 2]; m.c[i] = P[i * 7 + 3]; m.s[i] = P[i * 7 + 4]; m.p[i] = P[i * 7 + 5]; m.l[i] = P[i * 7 + 6]; m.h[i] = H(i * 1.7); }
  return m;
}
// view: { yaw, pitch, zoom, dy, fix (0..1 repaired), step (draw every n-th point), dot (dot size), team ([r, g, b]) }
export function drawStruct(g, m, w, h, t, v = {}) {
  // on GPU dots (gl-dots.js: the 🏗 page's model, Phex: "do 2 & 3"): every dot straight to the GPU, added like the sprites
  if (g.glGlow && g.glOn()) { eachDot(m, w, h, t, v, (sx, sy, r, ci, a) => g.glGlow(sx, sy, r, dotColour(ci, v.team), a)); return; }
  g.save(); g.globalCompositeOperation = 'lighter';
  eachDot(m, w, h, t, v, (sx, sy, r, ci, a) => { g.globalAlpha = a; g.drawImage(sprite(ci, v.team), sx - r, sy - r, r * 2, r * 2); });
  g.restore();
}
export const dotColour = (ci, team) => (ci === CI.team && team ? team : PAL[NAMES[ci]]);   // [r, g, b]
// every dot of the model as it is seen now: put(sx, sy, radius, colour index, alpha, how far away); the soft sprite's look is the caller's
export function eachDot(m, w, h, t, v, put) {
  const yaw = v.yaw ?? t * 0.35, pitch = v.pitch ?? 0.32, S = Math.min(w, h) * 0.4 * (v.zoom ?? 1), cx = w / 2, cy = h / 2 + (v.dy ?? 0) * h;
  const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), step = v.step ?? 1, ds = v.dot ?? Math.max(0.9, Math.min(w, h) / 260);
  const pr = m.parts.map((p) => { let a = p.spin * t; if (p.track) a = Math.sin(t * 0.7) * 0.9; return { ...p, ca: Math.cos(a), sa: Math.sin(a), sl: p.slide ? Math.sin(t * 0.5) * 0.55 : 0 }; });
  const fix = v.fix ?? 1;
  for (let i = 0; i < m.n; i += step) {
    let x = m.x[i], y = m.y[i], z = m.z[i]; const P = pr[m.p[i]], L = m.l[i];
    if (L === 4 && m.h[i] > ((t * 0.06) % 1.2)) continue;   // a hull being built
    if (P.spin || P.track) { const px = x - P.c[0], py = y - P.c[1], pz = z - P.c[2];
      if (P.axis === 'z') { x = P.c[0] + px * P.ca - py * P.sa; y = P.c[1] + px * P.sa + py * P.ca; }
      else if (P.axis === 'x') { y = P.c[1] + py * P.ca - pz * P.sa; z = P.c[2] + py * P.sa + pz * P.ca; }
      else { x = P.c[0] + px * P.ca - pz * P.sa; z = P.c[2] + px * P.sa + pz * P.ca; } }
    if (P.slide) x += P.sl;
    if (P.wave) z += Math.sin(x * 4 + t * 2 + y * 3) * 0.06;
    // view
    const X = x * cyw - z * syw, Z0 = x * syw + z * cyw, Y = y * cp - Z0 * sp, Z = y * sp + Z0 * cp;
    const k = 3.2 / (3.2 + Z), sx = cx + X * S * k, sy = cy - Y * S * k;
    let a = 0.35 + 0.65 * Math.min(1, Math.max(0, (1.2 - Z) / 2.2));
    if (L === 1) a *= 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * 4 + m.h[i] * 20));
    else if (L === 2) a *= 0.45 + 0.9 * Math.max(0, 1 - Math.abs(((t * 0.4) % 2) - 0.5 - (x + 1) / 2) * 3);
    else if (L === 3) a *= 0.7 + 0.3 * Math.sin(t * 3 + m.h[i] * 6);
    let ci = m.c[i]; if (v.fix != null && ci === CI.team && m.h[i] > fix) ci = CI.grey;
    put(sx, sy, m.s[i] * ds * k * 1.6, ci, Math.min(1, a * 0.9), Z);
  }
}
// The same model drawn often on the map (Rift Breach's anchors and HQs, Phex: "check it for optimisation in
// different zoom stages"): drawStruct puts one picture per dot, about 2,000 an anchor. Here the model is drawn
// into a picture of its own at most PIC_FPS (10) times a second, at a size in steps of PIC_STEP, and each copy on the
// map is one drawImage. Copies with the same key (model, colour, view) share it, so same-level anchors turn
// together (choice). key: a string for model + view; (x, y, w): where on g; alpha: the copy's see-through.
const PIC_FPS = 10, PIC_STEP = 1.15, PIC_MAX = 768, pics = new Map();
export function drawStructPic(g, m, key, x, y, w, t, v = {}, alpha = 1) {
  // on the map's GPU dots (gl-dots.js): every dot straight to the GPU, added like the sprites, no picture.
  // The pictures took 200 ms a frame on Phex's phone in Rift Breach (each repainted with ~2,000 drawImage)
  if (g.glGlow && g.glOn()) {
    const team = v.team;
    eachDot(m, w, w, t, { ...v, dot: v.dot ?? 1 }, (sx, sy, r, ci, a) => g.glGlow(x + sx, y + sy, r, ci === CI.team && team ? team : PAL[NAMES[ci]], a * alpha));
    return;
  }
  const dpr = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1);
  const size = Math.min(PIC_MAX, Math.round(PIC_STEP ** Math.ceil(Math.log(Math.max(8, w * dpr)) / Math.log(PIC_STEP))));
  const k = `${key}|${size}`, tq = Math.floor(t * PIC_FPS) / PIC_FPS;
  let p = pics.get(k);
  if (!p) {
    if (pics.size > 48) for (const [q, o] of pics) if (o.used < performance.now() - 4000) pics.delete(q);
    const c = document.createElement('canvas'); c.width = c.height = size;
    pics.set(k, (p = { c, t: NaN, used: 0 }));
  }
  p.used = performance.now();
  if (p.t !== tq) {
    const x2 = p.c.getContext('2d'); x2.setTransform(1, 0, 0, 1, 0, 0); x2.clearRect(0, 0, size, size);
    drawStruct(x2, m, size, size, tq, { ...v, dot: (v.dot ?? 1) * size / w, step: v.step ?? 1 });
    p.t = tq;
  }
  g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = alpha;
  g.drawImage(p.c, x, y, w, w);
  g.restore();
}
export const STRUCT_MODELS = Object.freeze(Object.keys(M));   // the twelve structures (taken before addModels)
