// Last Man Standing: the looks out of treasures, drawn over the game's own (docs/lms/wings.md, step 4;
// treasure.js says who wears what). Looks only, the team's colour stays the main colour: a look is a few
// dots round or behind a ship in its own colour.
//
//   drawMsDeco(g, x, y, R, t, d)          over a mothership: d { halo, pattern, sparks } colour keys
//   drawCrown(g, x, y, s, dir, t, col)    over a flagship: a ring of points ahead of it
//   drawTrail(g, x, y, s, dir, t, col, i) behind a ship: dots it leaves (i: which ship, so they differ)
//   drawGlow(g, x, y, s, dir, col)        a ship's engine glow
//   DECO_RGB[key]                         the colours ([r, g, b]) the looks use
import { BRAND } from '../../ui/brand.js';

const C = BRAND.color, TAU = Math.PI * 2;
const hex = (h) => { const v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
export const DECO_RGB = Object.freeze({ soft: hex(C['dot-soft']), amber: hex(C['mood-amber']), lilac: hex(C['mood-lilac']), rose: hex(C['mood-rose']), mint: hex(C['mood-mint']),
  coral: hex(C['mood-coral']), sky: hex(C['mood-sky']), ink: hex(C.ink), steel: [150, 170, 210], gold: [255, 222, 140], white: [255, 255, 255] });
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const H = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const dot = (g, x, y, r, c, a) => { g.fillStyle = rgba(c, a); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };

export function drawMsDeco(g, x, y, R, t, d = {}) {
  const r0 = Math.max(0.8, R * 0.03);
  if (d.halo) {   // a slow ring of dots, wide, every third brighter
    const c = DECO_RGB[d.halo] ?? DECO_RGB.soft, n = R < 16 ? 24 : 48;
    for (let i = 0; i < n; i++) { const a = i / n * TAU - t * 0.25; dot(g, x + Math.cos(a) * R * 1.62, y + Math.sin(a) * R * 1.62 * 0.92, r0 * (i % 3 ? 0.8 : 1.3), c, i % 3 ? 0.55 : 0.95); }
  }
  if (d.pattern) {   // dots on the hull's face in a turning band
    const c = DECO_RGB[d.pattern] ?? DECO_RGB.ink, n = R < 16 ? 10 : 22;
    for (let i = 0; i < n; i++) { const a = i / n * TAU + t * 0.35, k = Math.cos(a); if (k < 0) continue; dot(g, x + Math.sin(a) * R * 0.55, y + Math.sin(i * 1.7) * R * 0.18, r0 * (0.7 + 0.5 * k), c, 0.5 + 0.45 * k); }
  }
  if (d.sparks) {   // sparks that rise off it and fade
    const c = DECO_RGB[d.sparks] ?? DECO_RGB.amber;
    for (let i = 0; i < 12; i++) { const u = (t * 0.5 + H(i)) % 1, a = H(i + 9) * TAU; dot(g, x + Math.cos(a) * R * (0.7 + u * 1.2), y + Math.sin(a) * R * (0.7 + u * 1.2) - u * R * 0.5, r0 * (1.4 - u), c, 1 - u); }
  }
}
export function drawCrown(g, x, y, s, dir, t, col) {
  const c = DECO_RGB[col] ?? DECO_RGB.steel, cx = x + Math.cos(dir) * s * 0.2, cy = y + Math.sin(dir) * s * 0.2;
  for (let i = 0; i < 7; i++) { const a = dir - Math.PI / 2 + (i - 3) * 0.32, up = i % 2 ? 1.25 : 1.65, b = 0.8 + 0.2 * Math.sin(t * 3 + i); dot(g, cx + Math.cos(a) * s * up, cy + Math.sin(a) * s * up, s * (i % 2 ? 0.07 : 0.11), c, b); }
}
export function drawTrail(g, x, y, s, dir, t, col, i = 0) {
  const c = DECO_RGB[col] ?? DECO_RGB.soft, bx = -Math.cos(dir), by = -Math.sin(dir);
  for (let k = 1; k <= 6; k++) { const w = Math.sin(t * 6 + i * 1.3 + k) * s * 0.25; dot(g, x + bx * s * (0.8 + k * 0.55) - by * w, y + by * s * (0.8 + k * 0.55) + bx * w, Math.max(0.5, s * 0.14 * (1 - k / 8)), c, 0.75 - k * 0.1); }
}
export function drawGlow(g, x, y, s, dir, col) {
  const c = DECO_RGB[col] ?? DECO_RGB.sky, ex = x - Math.cos(dir) * s * 0.7, ey = y - Math.sin(dir) * s * 0.7, r = s * 0.9;
  if (!(r > 0)) return;
  const gr = g.createRadialGradient(ex, ey, 0, ex, ey, r); gr.addColorStop(0, rgba(c, 0.8)); gr.addColorStop(1, rgba(c, 0));
  g.fillStyle = gr; g.beginPath(); g.arc(ex, ey, r, 0, TAU); g.fill();
}
