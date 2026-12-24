// Last Man Standing: the space monsters (Phex 2026-12-15, "draft space monsters with
// dangerous looking animations. those guard treasures which give extra points",
// then "monsters look fine" on the mock canvas). Drawn from the mock as it was.
//
//   drawMonster(g, kind, x, y, R, t, tx, ty)   one monster, R its body's radius in px;
//                                               (tx, ty) what its eyes, arms and beams go for
//   drawTreasure(g, x, y, s, t, alpha)         the amber gem it guards
//   drawMonsterFar(g, kind, x, y, r, t)        a far-away monster: a small glowing knot
//   MONSTER_COLOUR[kind]
// In 3D once its model is there (ship-art.js, docs/lms/model-ships.md), until then and with ?ships=0 the dots.
// Units are the canvas's (CSS px). No state.

import { BRAND } from '../../ui/brand.js';
import { drawBeast } from './looks.js';
import { BEASTS } from '../../src/beasts/beasts.js';

const TAU = Math.PI * 2;
const B = BRAND.color;
const C = { night: B['night-900'], rim: '#2a3d6b', ink: '#eaf0ff', mute: '#9fb0d4', dot: B.dot, soft: B['dot-soft'],
  rose: B['mood-rose'], coral: B['mood-coral'], amber: B['mood-amber'], mint: B['mood-mint'], sky: B['mood-sky'], peri: B['mood-peri'], lilac: B['mood-lilac'], bad: B.bad };
const hex = (h) => { const v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
const mix = (a, b, k) => a.map((x, i) => Math.round(x + (b[i] - x) * k));
const rgba = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${Math.max(0, Math.min(1, a))})`;
const H = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const W = [255, 255, 255];
const fib = (n) => { const o = []; for (let i = 0; i < n; i++) { const y = 1 - (i + 0.5) / n * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; o.push([Math.cos(a) * r, y, Math.sin(a) * r]); } return o; };
const rotY = ([x, y, z], a) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)];
const L = [-0.55, -0.6, 0.58].map((v, _, a) => v / Math.hypot(...a));
const dot = (g, x, y, r, c, a = 1) => { g.fillStyle = rgba(c, a); g.beginPath(); g.arc(x, y, Math.max(0.4, r), 0, TAU); g.fill(); };
const glow = (g, x, y, r, c, a) => { r = Math.max(0.5, r); const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(c, a)); gr.addColorStop(1, rgba(c, 0)); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
const SPH = fib(420), SPH_S = fib(120);
// a lit sphere of dots
function ball(g, x, y, R, col, t, o = {}) {
  const base = hex(col), pts = (R < 20 ? SPH_S : SPH).map((p) => rotY(p, t * (o.spin ?? 0.3))).sort((a, b) => a[2] - b[2]);
  for (const n of pts) {
    const d = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2]);
    let c = mix(mix(hex(C.night), base, 0.18 + 0.82 * d), W, Math.pow(d, 16) * 0.7);
    if (o.veins) { const v = Math.pow(Math.max(0, Math.sin(n[0] * 9 + t * 2) * Math.sin(n[1] * 7 - t)), 6); c = mix(c, hex(o.veins), v); }
    dot(g, x + n[0] * R, y + n[1] * R * (o.squash ?? 1), R * (R < 20 ? 0.09 : 0.055) * (0.7 + 0.3 * n[2]), c, 0.4 + 0.6 * (n[2] * 0.5 + 0.5));
  }
}
// an eye: white, iris dots, a slit pupil that follows (tx, ty), a lid that blinks
function eye(g, x, y, r, col, tx, ty, blink = 0) {
  const a = Math.atan2(ty - y, tx - x), off = r * 0.35;
  const lid = Math.max(0.08, 1 - blink);
  for (let i = 0; i < 26; i++) { const q = i / 26 * TAU; dot(g, x + Math.cos(q) * r, y + Math.sin(q) * r * lid, r * 0.12, mix(hex(C.night), W, 0.75), 0.9); }
  glow(g, x, y, r * 1.4, hex(col), 0.25);
  if (lid < 0.3) return;
  const ix = x + Math.cos(a) * off, iy = y + Math.sin(a) * off * lid;
  for (let i = 0; i < 14; i++) { const q = i / 14 * TAU; dot(g, ix + Math.cos(q) * r * 0.45, iy + Math.sin(q) * r * 0.45 * lid, r * 0.12, hex(col), 1); }
  for (let k = -2; k <= 2; k++) dot(g, ix, iy + k * r * 0.1 * lid, r * 0.1, hex(C.night), 1);
  dot(g, ix - r * 0.2, iy - r * 0.2, r * 0.1, W, 0.9);
}
// the treasure: an amber gem of dots, sparkling
function treasure(g, x, y, s, t, a0 = 1) {
  glow(g, x, y, s * 2.6, hex(C.amber), 0.35 * a0);
  const pts = [[0, -1], [0.7, -0.35], [0.7, 0.35], [0, 1], [-0.7, 0.35], [-0.7, -0.35]];
  for (let k = 0; k < 6; k++) { const [ax, ay] = pts[k], [bx, by] = pts[(k + 1) % 6];
    for (let i = 0; i < 6; i++) { const f = i / 6; dot(g, x + (ax + (bx - ax) * f) * s, y + (ay + (by - ay) * f) * s, s * 0.11, mix(hex(C.amber), W, k < 2 ? 0.5 : 0), a0); } }
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const u = i * 0.25, v = j * 0.3; if (Math.abs(u) * 1.4 + Math.abs(v) > 0.85) continue; dot(g, x + u * s, y + v * s, s * 0.09, mix(hex(C.amber), W, Math.max(0, -u - v) * 0.6), 0.85 * a0); }
  for (let i = 0; i < 4; i++) { const q = t * 1.3 + i * 1.7, f = (q % 1); const sx = x + Math.cos(i * 2.1) * s * 1.6, sy = y + Math.sin(i * 2.1) * s * 1.6;
    const k = Math.sin(f * Math.PI); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) dot(g, sx + dx * k * s * 0.35, sy + dy * k * s * 0.35, s * 0.06, W, k * a0); dot(g, sx, sy, s * 0.1, W, k * a0); }
}
// a dart ship of dots
function ship(g, x, y, s, col, head, a = 1) {
  const P = [[1.2, 0], [0.4, 0.35], [0.4, -0.35], [-0.4, 0.7], [-0.4, -0.7], [-0.2, 0]], c = Math.cos(head), sn = Math.sin(head);
  for (const [px, py] of P) dot(g, x + (px * c - py * sn) * s, y + (px * sn + py * c) * s, s * 0.3, hex(col), a);
}
// a chain of dots along a wavy limb from (x, y) at angle a; returns its tip
function limb(g, x, y, a, len, n, t, ph, col, r0, o = {}) {
  let px = x, py = y, ang = a;
  for (let i = 0; i < n; i++) {
    const f = i / n;
    ang += Math.sin(t * (o.speed ?? 2.4) + ph + f * 4) * (o.wave ?? 0.22) + (o.curl ?? 0) * f;
    px += Math.cos(ang) * len / n; py += Math.sin(ang) * len / n;
    const c = mix(hex(col), o.tip ? hex(o.tip) : W, Math.pow(f, 3) * 0.7);
    dot(g, px, py, r0 * (1 - f * 0.75), c, 0.95);
    if (o.suckers && i % 3 === 1) dot(g, px + Math.cos(ang + 1.57) * r0 * 0.7 * (1 - f), py + Math.sin(ang + 1.57) * r0 * 0.7 * (1 - f), r0 * 0.25 * (1 - f), mix(hex(col), W, 0.5), 0.8);
  }
  return [px, py, ang];
}

// ---------- the six ----------
// Kraken: a bulging dotted body, one huge eye, eight tentacles, two lash out in turn
function kraken(g, x, y, R, t, tx, ty) {
  glow(g, x, y, R * 3, hex(C.lilac), 0.12);
  for (let k = 0; k < 8; k++) {
    const a = Math.PI * 0.15 + k / 8 * Math.PI * 0.7 + Math.PI * 0.05, lash = (Math.floor(t / 1.6) % 8 === k) ? Math.sin(((t % 1.6) / 1.6) * Math.PI) : 0;
    const aim = lash ? Math.atan2(ty - y, tx - x) : a;
    limb(g, x + Math.cos(a) * R * 0.7, y + Math.sin(a) * R * 0.7, a * (1 - lash) + aim * lash, R * (2.2 + lash * 1.6), 26, t, k * 1.3, C.lilac, R * 0.16, { suckers: true, tip: C.rose, wave: 0.18 * (1 - lash * 0.8) });
  }
  ball(g, x, y - R * 0.2, R, C.lilac, t * 0.3, { squash: 1.15, veins: C.rose });
  eye(g, x, y - R * 0.2, R * 0.42, C.rose, tx, ty, Math.max(0, Math.sin(t * 0.7) - 0.97) * 30);
}
// Void Maw: a black hole ringed with teeth; dots are dragged in, the jaws snap
function maw(g, x, y, R, t, tx, ty) {
  const snap = Math.pow(Math.max(0, Math.sin(t * 1.4)), 8), open = 1 - snap * 0.45;
  glow(g, x, y, R * 2.6, hex(C.coral), 0.16);
  for (let i = 0; i < 220; i++) { const f = ((t * 0.35 + H(i)) % 1), a = H(i * 3) * TAU + f * 5, r = R * (2.4 - f * 2.0);
    dot(g, x + Math.cos(a) * r, y + Math.sin(a) * r, 1.4 * (1 - f) + 0.4, mix(hex(C.peri), hex(C.coral), f), 1 - f * 0.6); }
  glow(g, x, y, R * open, hex(C.night), 1); dot(g, x, y, R * 0.5 * open, hex(C.night), 1);
  for (const [rr, n, dir, sz] of [[R * open, 22, 1, 0.22], [R * 0.72 * open, 16, -1, 0.17]]) for (let i = 0; i < n; i++) {
    const a = i / n * TAU + t * 0.4 * dir, ca = Math.cos(a), sa = Math.sin(a);
    for (let k = 0; k < 5; k++) { const f = k / 5, w = (1 - f) * R * sz * 0.5; dot(g, x + ca * (rr - f * R * sz), y + sa * (rr - f * R * sz), Math.max(0.8, w * 0.5), mix(W, hex(C.coral), f * 0.6), 1); }
  }
  for (let i = 0; i < 60; i++) { const a = i / 60 * TAU; dot(g, x + Math.cos(a) * R * 1.12 * open, y + Math.sin(a) * R * 1.12 * open, 1.6, hex(C.coral), 0.6 + 0.4 * Math.sin(a * 5 + t * 4)); }
}
// Star Wyrm: a long armoured serpent coiling round its treasure, horned head, a breath of sparks
function wyrm(g, x, y, R, t, tx, ty) {
  const segs = 34, pts = [];
  for (let i = 0; i < segs; i++) { const u = t * 0.6 - i * 0.12; pts.push([x + Math.sin(u) * R * 2.2, y + Math.sin(u * 2) * R * 1.1]); }
  for (let i = segs - 1; i >= 0; i--) { const [px, py] = pts[i], f = i / segs, r = R * (0.42 - f * 0.3);
    for (let k = 0; k < 10; k++) { const q = k / 10 * TAU; dot(g, px + Math.cos(q) * r, py + Math.sin(q) * r, r * 0.16, mix(hex(C.mint), hex(C.sky), f), 0.85); }
    dot(g, px, py, r * 0.4, mix(hex(C.mint), W, 0.3), 0.6);
    if (i % 3 === 0 && i) { const [qx, qy] = pts[i - 1], a = Math.atan2(py - qy, px - qx) + Math.PI / 2; dot(g, px + Math.cos(a) * r * 1.5, py + Math.sin(a) * r * 1.5, r * 0.2, hex(C.amber), 0.9); }
  }
  const [hx, hy] = pts[0], [nx, ny] = pts[1], ha = Math.atan2(hy - ny, hx - nx);
  for (const s of [-1, 1]) limb(g, hx, hy, ha + s * 2.4, R * 0.7, 8, t, s, C.amber, R * 0.08, { wave: 0.05, curl: -s * 0.15 });
  eye(g, hx + Math.cos(ha + 0.6) * R * 0.2, hy + Math.sin(ha + 0.6) * R * 0.2, R * 0.12, C.amber, tx, ty);
  eye(g, hx + Math.cos(ha - 0.6) * R * 0.2, hy + Math.sin(ha - 0.6) * R * 0.2, R * 0.12, C.amber, tx, ty);
  const br = Math.max(0, Math.sin(t * 0.9)); if (br > 0.3) for (let i = 0; i < 40; i++) { const f = H(i + Math.floor(t * 12)), a = ha + (H(i * 7) - 0.5) * 0.6; dot(g, hx + Math.cos(a) * R * f * 2.2, hy + Math.sin(a) * R * f * 2.2, 2 * (1 - f) + 0.5, mix(hex(C.amber), hex(C.coral), f), br * (1 - f)); }
}
// Hive Queen: a bloated, pulsing abdomen; a swarm of drones orbits and darts at whatever comes close
function hive(g, x, y, R, t, tx, ty) {
  glow(g, x, y, R * 3, hex(C.amber), 0.1);
  const pulse = 1 + Math.sin(t * 3) * 0.06;
  ball(g, x, y + R * 0.3, R * 1.1 * pulse, C.amber, t * 0.2, { squash: 0.8, veins: C.coral });
  for (let k = 0; k < 7; k++) for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; dot(g, x + Math.cos(a) * R * 1.1 * pulse, y + R * 0.3 + (k - 3) * R * 0.16 + Math.sin(a) * R * 0.08, 1.2, hex(C.coral), 0.25); }
  ball(g, x, y - R * 0.8, R * 0.45, C.coral, t);
  eye(g, x - R * 0.18, y - R * 0.9, R * 0.12, C.bad, tx, ty); eye(g, x + R * 0.18, y - R * 0.9, R * 0.12, C.bad, tx, ty);
  for (let i = 0; i < 46; i++) {
    const sortie = i % 6 === Math.floor(t * 0.8) % 6 ? Math.sin(((t * 0.8) % 1) * Math.PI) : 0;
    const a = t * (0.8 + H(i) * 0.8) + i, r = R * (1.6 + H(i * 5) * 1.0);
    let px = x + Math.cos(a) * r, py = y + Math.sin(a) * r * 0.7;
    px += (tx - px) * sortie * 0.8; py += (ty - py) * sortie * 0.8;
    const wing = Math.sin(t * 40 + i) * 2;
    dot(g, px, py, 2.2, hex(C.amber), 1); dot(g, px - 2, py - wing, 1.3, W, 0.6); dot(g, px + 2, py + wing, 1.3, W, 0.6);
  }
}
// Crystal Spider: a faceted body of dots, eight jointed legs stepping, venom dripping from its fangs
function spider(g, x, y, R, t, tx, ty) {
  glow(g, x, y, R * 3, hex(C.mint), 0.1);
  for (let k = 0; k < 8; k++) {
    const side = k < 4 ? -1 : 1, j = k % 4, base = side < 0 ? Math.PI : 0, a = base + side * (-0.9 + j * 0.55), step = Math.sin(t * 4 + k * 1.3) * 0.25;
    const kx = x + Math.cos(a + step) * R * 1.5, ky = y + Math.sin(a + step) * R * 1.5 - R * 0.9;
    const fx = x + Math.cos(a + step * 0.5) * R * 2.8, fy = y + Math.sin(a + step * 0.5) * R * 1.6 + R * 0.6;
    for (const [ax, ay, bx, by] of [[x, y, kx, ky], [kx, ky, fx, fy]]) for (let i = 0; i <= 10; i++) { const f = i / 10; dot(g, ax + (bx - ax) * f, ay + (by - ay) * f, R * 0.07, mix(hex(C.mint), hex(C.sky), f), 0.9); }
    dot(g, kx, ky, R * 0.1, W, 0.8);
  }
  // the body: crystal facets
  for (let j = -5; j <= 5; j++) for (let i = -6; i <= 6; i++) { const u = i / 6, v = j / 5; if (Math.abs(u) + Math.abs(v) * 0.9 > 1) continue;
    const lit = Math.max(0, -u * 0.6 - v * 0.8 + Math.sin(t * 2 + i + j) * 0.2); dot(g, x + u * R * 1.1, y + v * R * 0.9, R * 0.07, mix(hex(C.mint), W, lit * 0.8), 0.7 + lit * 0.3); }
  for (let i = 0; i < 6; i++) eye(g, x + (i - 2.5) * R * 0.18, y - R * 0.55 - Math.abs(i - 2.5) * R * 0.05, R * 0.07, C.bad, tx, ty);
  for (const s of [-1, 1]) { const fx = x + s * R * 0.25, fy = y + R * 0.9; for (let i = 0; i < 6; i++) dot(g, fx - s * i * 0.8, fy + i * R * 0.06, R * 0.06, W, 0.9);
    const d = (t * 0.7 + (s + 1) * 0.3) % 1; dot(g, fx - s * 4, fy + R * 0.4 + d * R * 1.2, R * 0.08 * (1 - d * 0.5), hex(C.mint), 1 - d); }
}
// Watcher: a knot of eyes on stalks; all of them turn to you, then the big one fires a beam
function watcher(g, x, y, R, t, tx, ty) {
  glow(g, x, y, R * 3, hex(C.rose), 0.1);
  ball(g, x, y, R * 0.9, C.rose, t * 0.2, { veins: C.lilac });
  const fire = Math.max(0, Math.sin(t * 0.8)) > 0.85;
  for (let k = 0; k < 9; k++) {
    const a = k / 9 * TAU + Math.sin(t + k) * 0.15;
    const [ex, ey] = limb(g, x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.8, a, R * (1 + H(k) * 0.8), 12, t, k, C.rose, R * 0.1, { wave: 0.12, speed: 1.8 });
    eye(g, ex, ey, R * (0.18 + H(k * 3) * 0.1), C.lilac, tx, ty, Math.max(0, Math.sin(t * 1.3 + k * 2) - 0.96) * 25);
  }
  eye(g, x, y, R * 0.5, C.bad, tx, ty);
  if (fire) { const a = Math.atan2(ty - y, tx - x); for (let i = 0; i < 60; i++) { const f = i / 60; dot(g, x + Math.cos(a) * R * (0.5 + f * 4), y + Math.sin(a) * R * (0.5 + f * 4) + Math.sin(f * 30 + t * 40) * 2, 2.4 * (1 - f * 0.5), mix(W, hex(C.bad), f), 1 - f * 0.4); } }
}

const LOOKS = { kraken, maw, wyrm, hive, spider, watcher };
export const MONSTER_COLOUR = { kraken: C.lilac, maw: C.coral, wyrm: C.mint, hive: C.amber, spider: C.mint, watcher: C.rose };
// in 3D: half its length in R; it turns to (tx, ty)
const BODY = { kraken: 2.5, maw: 1.35, wyrm: 2.9, hive: 2, spider: 2.6, watcher: 2.1 };
export function drawMonster(g, kind, x, y, R, t, tx = x, ty = y + R * 4, o = {}) {
  const size = BODY[kind] ?? 2.5, colour = o.rage ? C.bad : MONSTER_COLOUR[kind] ?? C.lilac;
  if (R * size > 12 && drawBeast(g, kind, x, y, R * size, colour, Math.atan2(ty - y, tx - x), t * (BEASTS[kind]?.speed ?? 1), o.rage ? 0.3 : 0.2, false, o.calm ?? 1)) return;
  (LOOKS[kind] ?? kraken)(g, x, y, R, t, tx, ty);
}
export const drawTreasure = treasure;
export function drawMonsterFar(g, kind, x, y, r, t) {
  const c = hex(MONSTER_COLOUR[kind] ?? C.lilac);
  glow(g, x, y, r * 2.4, c, 0.35);
  for (let i = 0; i < 9; i++) { const a = i / 9 * TAU + t * 0.8; dot(g, x + Math.cos(a) * r, y + Math.sin(a) * r, Math.max(0.8, r * 0.2), c, 0.9); }
  dot(g, x, y, Math.max(1, r * 0.45), hex(C.bad), 0.9);
}
// the drawing pieces, for battle-fx.js (attacks, family)
export const PARTS = Object.freeze({ ball, eye, limb, dot, glow, hex, mix, H, ship, maw, C, TAU });
