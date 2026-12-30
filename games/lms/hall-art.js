// Last Man Standing: a Wing's hall as a 3D model of dots (docs/lms/wings.md, step 2), from its recipe
// (hall.js), in the structures' way (struct-art.js) and from the plan's mock (docs/mocks/lms/wings.jpg).
// The same recipe gives the same dots on every phone.
//
//   hallModel(recipe, { tier, members, on })   the model: a heart in the middle, a frame of orbits whose
//                     slots hold the works, member lights round the heart (lit: played today), a gold
//                     trophy ring, the sky's dust and nebula; tier 1..4 sets the size and the slots
//   pieceModel(kind, key, recipe)   one piece alone for an option key: 'heart', 'frame', 'work',
//                     'trophy', 'dust', 'light' (kept per kind + key + colours)
//   stale(model)      a solid piece has arrived since it was made (hall-models.js): make it again
//   drawHall          (hall-models.js) draws either, its pieces solid; view.team gives the team colour as [r, g, b]
//
// Art: its own colours and light (brand.md: art keeps its own). The team's colour stays on the heart's
// plate and the member lights, so a hall always shows whose side it is on (choice in the plan).
import { dotBuilder as B, finishModel } from './struct-art.js';
import { hallArt } from './hall-models.js';
import { cleanRecipe, worksMax, trophyMax } from './hall.js';
import { H, TAU } from '../../src/core/paint2d.js';

const OWN_ALL = ['heart-eye', 'heart-maw', 'heart-abyss', 'dust-scales', 'dust-drones', 'dust-shards'];   // a model shows what it is given
const LIT = { steady: 0, pulse: 3, sweep: 2, blink: 1 };

// ---------- hearts: c = { r (size), a, b, metal, lit } ----------
export const HEART = {
  forge(b, c) { const r = c.r; b.light(3).sphere(0, 0, 0, r, c.a, 700, 1.1).light(0); b.sphere(0, 0, 0, r * 0.7, 'white', 120, 1.2);
    b.light(c.lit || 1); for (let i = 0; i < 80; i++) { const a = H(i) * TAU, e = H(i + 7) * 1.4 - 0.7, d = r * (1.05 + H(i + 3) * 0.5); b.pt(Math.cos(a) * Math.cos(e) * d, Math.sin(e) * d, Math.sin(a) * Math.cos(e) * d, c.b, 0.8); } b.light(0); },
  cage(b, c) { const r = c.r; b.light(3).sphere(0, 0, 0, r * 0.75, c.a, 500, 1.1).light(0); b.part([0, 0, 0], 0.25);
    for (let k = 0; k < 6; k++) b.ring(0, 0, 0, r * 1.05, c.metal, 0, 0.9, k / 6 * Math.PI, 'x');
    b.ring(0, 0, 0, r * 1.05, c.metal, 0, 0.9); b.light(c.lit); for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; b.pt(Math.cos(a) * r * 1.05, 0, Math.sin(a) * r * 1.05, c.b, 1.6); } b.light(0).root(); },
  binary(b, c) { const r = c.r; b.part([0, 0, 0], 0.5); const d = r * 0.95; b.light(3).sphere(-d, 0, 0, r * 0.55, c.a, 300, 1.1).sphere(d, 0, 0, r * 0.4, c.b, 220, 1.1).light(0);
    b.seg([-d, 0, 0], [d, 0, 0], c.metal, 0.02, 0.8); b.ring(0, 0, 0, d, c.metal, 0, 0.5); b.root(); },
  hole(b, c) { const r = c.r; b.sphere(0, 0, 0, r * 0.45, 'dark', 260, 0.5); b.light(3).ring(0, 0, 0, r * 0.5, 'white', 0, 1.2).light(0);
    b.part([0, 0, 0], 0.8); for (let i = 0; i < 900; i++) { const a = H(i) * TAU, d = r * (0.6 + Math.pow(H(i + 1), 1.6) * 1.3); b.pt(Math.cos(a) * d, (H(i + 2) - 0.5) * 0.03, Math.sin(a) * d, d < r * 1.05 ? 'white' : (i % 3 ? c.a : c.b), 0.7); } b.root(); },
  crystal(b, c) { const r = c.r; b.part([0, 0, 0], 0.4); const t = [0, r * 1.5, 0], u = [0, -r * 1.5, 0], m = (a) => [Math.cos(a) * r * 0.8, 0, Math.sin(a) * r * 0.8];
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.seg(t, m(a), c.a, 0.016, 1.1).seg(m(a), u, c.a, 0.016, 1.1).seg(m(a), m(a + TAU / 6), c.b, 0.02, 0.9); }
    b.light(3).sphere(0, 0, 0, r * 0.3, c.b, 80, 1.6).light(0).root(); },
  clock(b, c) { const r = c.r, AX = ['y', 'x', 'z'];
    for (let k = 0; k < 3; k++) { b.part([0, 0, 0], (k % 2 ? -1 : 1) * (0.3 + k * 0.25), AX[k]); const rr = r * (0.7 + k * 0.28);
      b.ring(0, 0, 0, rr, k ? c.metal : c.a, 0, 1, 0, AX[k]);
      for (let i = 0; i < 18; i++) { const a = i / 18 * TAU, cs = Math.cos(a), sn = Math.sin(a), o = rr * 1.1; const p = AX[k] === 'y' ? [cs * o, 0, sn * o] : AX[k] === 'x' ? [0, cs * o, sn * o] : [cs * o, sn * o, 0]; b.pt(p[0], p[1], p[2], c.b, 1.2); } }
    b.root().light(3).sphere(0, 0, 0, r * 0.35, 'gold', 140, 1.3).light(0); },
  // treasure hearts (treasure.js Wing looks): the watcher's eye, the maw's jaws, the kraken's abyss
  eye(b, c) { const r = c.r; b.sphere(0, 0, 0, r, 'white', 500, 0.9); b.light(3).sphere(r * 0.55, 0, 0, r * 0.45, 'rose', 160, 1.2).sphere(r * 0.85, 0, 0, r * 0.2, 'dark', 60, 1).light(0);
    b.part([0, 0, 0], 0.3); for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; b.seg([Math.cos(a) * r * 1.1, Math.sin(a) * r * 0.4, Math.sin(a) * r * 1.1], [Math.cos(a) * r * 1.6, Math.sin(a) * r * 0.6, Math.sin(a) * r * 1.6], c.b, 0.02, 0.9); } b.root(); },
  maw(b, c) { const r = c.r; b.part([0, 0, 0], 0.35); for (let k = 0; k < 2; k++) { const s = k ? 1 : -1; for (let i = 0; i < 220; i++) { const a = H(i + k * 300) * TAU, e = H(i + 7 + k * 300) * 1.4; b.pt(Math.cos(a) * Math.sin(e) * r, s * (0.15 * r + Math.cos(e) * r * 0.7), Math.sin(a) * Math.sin(e) * r, 'coral', 1); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.seg([Math.cos(a) * r * 0.9, s * 0.12 * r, Math.sin(a) * r * 0.9], [Math.cos(a) * r * 0.75, -s * 0.15 * r, Math.sin(a) * r * 0.75], 'white', 0.02, 0.9); } }
    b.light(3).sphere(0, 0, 0, r * 0.25, c.a, 60, 1.4).light(0).root(); },
  abyss(b, c) { const r = c.r; b.sphere(0, 0, 0, r * 0.6, 'dark', 260, 0.6); b.light(3).ring(0, 0, 0, r * 0.62, 'lilac', 0, 1.2).light(0);
    for (let k = 0; k < 8; k++) { b.part([0, 0, 0], 0.2 + k * 0.03); const a0 = k / 8 * TAU; for (let i = 0; i < 40; i++) { const u = i / 40, a = a0 + u * 2.2, d = r * (0.6 + u * 1.3); b.pt(Math.cos(a) * d, Math.sin(u * 7 + k) * r * 0.2, Math.sin(a) * d, i % 4 ? 'lilac' : c.b, 1.1 - u * 0.6); } } b.root(); },
};

// ---------- frames: the scaffold, and the slots where works sit ----------
export function frame(b, c, kind, n) {
  const S = [];
  if (kind === 'rings' || kind === 'gyro') {
    for (let k = 0; k < n; k++) { const R = 0.5 + k * 0.17, tilt = kind === 'gyro' ? [0.5, -0.6, 1.1, -1.2][k] : 0.05 * k;
      b.part([0, 0, 0], 0.15 + 0.05 * (n - k)); b.ring(0, 0, 0, R, k % 2 ? c.metal : 'soft', 0, 0.55, tilt); b.root();
      const m = [1, 2, 2, 3][k] + (k === n - 1 ? 1 : 0); for (let i = 0; i < m; i++) { const a = i / m * TAU + k; const x = Math.cos(a) * R; let z = Math.sin(a) * R; const y = -z * Math.sin(tilt); z = z * Math.cos(tilt); S.push([x, y, z]); } }
  } else if (kind === 'spiral') {
    for (let arm = 0; arm < 3; arm++) { b.part([0, 0, 0], 0.18); for (let i = 0; i < 160; i++) { const u = i / 160, a = arm / 3 * TAU + u * 3.2, d = 0.3 + u * (0.4 + 0.15 * n); b.pt(Math.cos(a) * d, Math.sin(u * 9) * 0.02, Math.sin(a) * d, u > 0.7 ? c.b : c.metal, 0.6 + (1 - u) * 0.3); } b.root();
      for (let s = 1; s <= Math.ceil(n * 1.2); s++) { const u = s / (n * 1.2 + 0.5), a = arm / 3 * TAU + u * 3.2, d = 0.3 + u * (0.4 + 0.15 * n); S.push([Math.cos(a) * d, 0, Math.sin(a) * d]); } }
  } else if (kind === 'column') {
    const top = 0.35 + n * 0.17; b.seg([0, -top, 0], [0, top, 0], c.metal, 0.02, 1); b.light(c.lit || 2).seg([0.03, -top, 0], [0.03, top, 0], c.b, 0.04, 0.8).light(0);
    for (let k = 0; k < n + 1; k++) { const y = -top + (k + 0.5) / (n + 1) * top * 2; if (Math.abs(y) < 0.2) continue; b.part([0, y, 0], 0.3 * (k % 2 ? 1 : -1)); b.ring(0, y, 0, 0.42, 'soft', 0, 0.55); b.root();
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + k; S.push([Math.cos(a) * 0.42, y, Math.sin(a) * 0.42]); } }
    b.light(1).sphere(0, top + 0.05, 0, 0.05, c.b, 30, 1.8).light(0);
  } else {   // lattice
    const h = 0.42 + n * 0.08; b.part([0, 0, 0], 0.12); b.box(-h, -h, -h, h, h, h, c.metal, 0.8);
    const q = [[-h, -h, -h], [h, -h, -h], [h, -h, h], [-h, -h, h], [-h, h, -h], [h, h, -h], [h, h, h], [-h, h, h]];
    for (const p of q) b.seg([0, 0, 0], p, 'soft', 0.05, 0.5); b.root(); S.push(...q, [0, h * 1.3, 0], [0, -h * 1.3, 0]);
  }
  return S;
}

// ---------- works: the megastructures on the slots (p: where, k: size) ----------
export const WORK = {
  ringworld(b, p, k, c) { b.part(p, 0.6); for (let i = 0; i < 150; i++) { const a = i / 150 * TAU; for (const w of [-1, 1]) b.pt(p[0] + Math.cos(a) * k, p[1] + w * k * 0.12, p[2] + Math.sin(a) * k, c.metal, 0.6); b.pt(p[0] + Math.cos(a) * k * 0.97, p[1], p[2] + Math.sin(a) * k * 0.97, i % 9 < 5 ? 'mint' : 'sky', 0.7); } b.root(); },
  swarm(b, p, k, c) { b.light(c.lit || 1); for (let i = 0; i < 70; i++) { const y = H(i * 3) * 2 - 1, q = Math.sqrt(1 - y * y), a = H(i * 5) * TAU; b.pt(p[0] + Math.cos(a) * q * k, p[1] + y * k, p[2] + Math.sin(a) * q * k, c.a, 0.9); } b.light(0); b.sphere(p[0], p[1], p[2], k * 0.3, c.a, 40, 1); },
  yard(b, p, k, c) { for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI; b.pt(p[0] + Math.cos(a) * k, p[1] + Math.sin(a) * k, p[2], c.metal, 0.9); }
    b.box(p[0] - k * 0.5, p[1] - k * 0.1, p[2] - k * 0.2, p[0] + k * 0.5, p[1] + k * 0.15, p[2] + k * 0.2, c.metal, 0.6); b.light(4).sphere(p[0], p[1] + k * 0.4, p[2], k * 0.3, c.a, 60, 1).light(0); },
  dish(b, p, k, c) { b.part(p, 0.4); for (let i = 0; i < 90; i++) { const a = H(i) * TAU, d = Math.sqrt(H(i + 1)) * k; b.pt(p[0] + Math.cos(a) * d, p[1] + d * d / k * 0.6, p[2] + Math.sin(a) * d, c.metal, 0.7); } b.seg(p, [p[0], p[1] + k * 0.9, p[2]], c.b, 0.02, 0.9); b.light(c.lit || 1).pt(p[0], p[1] + k * 0.95, p[2], c.b, 2).light(0).root(); },
  spire(b, p, k, c) { b.prism(p[0], p[1] - k * 0.3, p[1] + k * 1.4, p[2], k * 0.28, 4, c.metal, 0, 0.02, 3); b.light(c.lit || 1).sphere(p[0], p[1] + k * 1.45, p[2], k * 0.1, c.b, 20, 1.8).light(0); },
  garden(b, p, k) { b.sphere(p[0], p[1], p[2], k * 0.7, 'mint', 160, 0.9); for (let i = 0; i < 25; i++) { const y = H(i + 40) * 2 - 1, q = Math.sqrt(1 - y * y), a = H(i + 41) * TAU; b.pt(p[0] + Math.cos(a) * q * k * 0.72, p[1] + y * k * 0.72, p[2] + Math.sin(a) * q * k * 0.72, i % 2 ? 'sky' : 'amber', 1.1); } b.ring(p[0], p[1], p[2], k, 'sky', 50, 0.5, 0.4); },
  statue(b, p, k, c) { b.sphere(p[0], p[1], p[2], k * 0.6, c.metal, 140, 0.8); b.ring(p[0], p[1], p[2], k * 0.85, c.a, 60, 1.1); b.light(3).ring(p[0], p[1], p[2], k * 0.62, c.b, 40, 1, Math.PI / 2, 'x').light(0); b.seg([p[0], p[1] - k * 0.6, p[2]], [p[0], p[1] - k * 1.1, p[2]], c.metal, 0.02, 0.8); },
  arch(b, p, k, c) { b.part(p, 0.3); b.ring(p[0], p[1], p[2], k, c.metal, 70, 1, 0, 'z'); b.light(3); for (let i = 0; i < 60; i++) { const a = H(i) * TAU, d = Math.sqrt(H(i + 2)) * k * 0.85; b.pt(p[0] + Math.cos(a) * d, p[1] + Math.sin(a) * d, p[2], 'lilac', 0.8); } b.light(0).root(); },
  archive(b, p, k, c) { const h = k * 0.5; b.box(p[0] - h, p[1] - h, p[2] - h, p[0] + h, p[1] + h, p[2] + h, c.metal, 0.8, h / 2.5); b.light(c.lit || 1).sphere(p[0], p[1] + h + 0.03, p[2], 0.025, c.b, 10, 1.5).light(0); },
  forge(b, p, k, c) { b.sphere(p[0], p[1], p[2], k * 0.55, 'hull', 120, 0.8); b.light(3).sphere(p[0], p[1], p[2], k * 0.3, 'coral', 60, 1.2).light(0); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; b.seg([p[0] + Math.cos(a) * k * 0.55, p[1], p[2] + Math.sin(a) * k * 0.55], [p[0] + Math.cos(a) * k * 0.9, p[1], p[2] + Math.sin(a) * k * 0.9], c.metal, 0.02, 0.8); } },
};

// ---------- trophies on the gold ring ----------
export const TROPHY = {
  banner(b, p, k, c) { b.sphere(p[0], p[1], p[2], k * 0.35, 'steel', 50, 0.8); for (let i = 0; i < 9; i++) for (let j = 0; j < 6; j++) b.pt(p[0] + k * 0.4 + i * k * 0.07, p[1] + k * 0.1 + j * k * 0.07 - Math.sin(i * 0.7) * k * 0.05, p[2], (i + j) % 3 ? c.a : c.b, 0.8); b.seg([p[0] + k * 0.4, p[1] - k * 0.4, p[2]], [p[0] + k * 0.4, p[1] + k * 0.55, p[2]], 'ink', 0.02, 0.7); },
  wreck(b, p, k) { for (let i = 0; i < 7; i++) { const a = H(i + 70) * TAU, e = H(i + 71) - 0.5; b.seg([p[0] + Math.cos(a) * k * 0.15, p[1] + e * k * 0.3, p[2] + Math.sin(a) * k * 0.15], [p[0] + Math.cos(a) * k * 0.7, p[1] + e * k, p[2] + Math.sin(a) * k * 0.7], i % 3 ? 'grey' : 'rose', 0.03, 0.8); } b.light(1).pt(p[0], p[1], p[2], 'coral', 1.6).light(0); },
  shard(b, p, k) { const t = [p[0], p[1] + k * 0.7, p[2]], u = [p[0], p[1] - k * 0.5, p[2]]; for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; const m = [p[0] + Math.cos(a) * k * 0.22, p[1], p[2] + Math.sin(a) * k * 0.22]; b.seg(t, m, 'lilac', 0.015, 1).seg(m, u, 'lilac', 0.015, 1); } b.light(3).pt(p[0], p[1], p[2], 'rose', 1.8).light(0); },
  vault(b, p, k) { const v = [[0, 0.6], [-0.52, -0.3], [0.52, -0.3]].map(([x, y]) => [p[0] + x * k, p[1] + y * k, p[2]]); for (let i = 0; i < 3; i++) b.seg(v[i], v[(i + 1) % 3], 'gold', 0.015, 1.1); b.light(3).pt(p[0], p[1], p[2], 'white', 2).light(0); },
};

// ---------- the sky: dust of the hall's own kind, a faint nebula ----------
const DUST = {
  embers: { c: 'coral', c2: 'amber', l: 1, s: 0.7 }, snow: { c: 'ink', c2: 'soft', l: 0, s: 0.5 },
  motes: { c: 'A', c2: 'B', l: 3, s: 0.55 }, sparks: { c: 'amber', c2: 'white', l: 1, s: 0.9 }, comets: { c: 'sky', c2: 'white', l: 0, s: 0.6, tail: true },
  // treasure dusts (treasure.js Wing looks)
  scales: { c: 'mint', c2: 'sky', l: 2, s: 0.8 }, drones: { c: 'amber', c2: 'coral', l: 1, s: 0.75 }, shards: { c: 'sky', c2: 'white', l: 3, s: 0.85 },
};
export function dust(b, kind, c, R = 1.2) {
  const d = DUST[kind]; if (!d) return;
  const c1 = d.c === 'A' ? c.a : d.c, c2 = d.c2 === 'B' ? c.b : d.c2;
  b.light(d.l);
  if (d.tail) { for (let i = 0; i < 14; i++) { const a = H(i + 900) * TAU, y = (H(i + 901) - 0.5) * 0.8, r = R + H(i + 902) * 0.6, x = Math.cos(a) * r, z = Math.sin(a) * r; b.pt(x, y, z, c2, 1.4); for (let j = 1; j < 9; j++) b.pt(x + Math.sin(a) * j * 0.02, y, z - Math.cos(a) * j * 0.02, c1, d.s * (1 - j / 10)); } }
  else for (let i = 0; i < 260; i++) { const y = H(i + 500) * 2 - 1, q = Math.sqrt(1 - y * y), a = H(i + 501) * TAU, r = R + H(i + 502) * 0.6; b.pt(Math.cos(a) * q * r, y * r * 0.6, Math.sin(a) * q * r, i % 4 ? c1 : c2, d.s); }
  b.light(0);
}
function nebula(b, tint, R) {
  if (!tint || tint === 'none') return;
  for (let i = 0; i < 520; i++) { const a = H(i + 1300) * TAU, r = R * (0.75 + H(i + 1301) * 0.9), y = (H(i + 1302) - 0.5) * 0.5 * (1.5 - r / R / 1.2); b.pt(Math.cos(a) * r, y - 0.3, Math.sin(a) * r * 0.85, tint, 0.45 + H(i + 1303) * 0.35); }
}

// the slot size and heart size by tier
const heartR = (tier) => 0.14 + tier * 0.03;
const workK = (tier) => 0.07 + tier * 0.01;
// the solid models a little larger than their dots, to be read (choice)
const HEART_K = 1.35, WORK_K = 1.45, TROPHY_K = 1.1;

export function hallBuilder(recipe, { tier = 1, members = 8, on = members } = {}) {
  tier = Math.max(1, Math.min(4, tier | 0));
  const r = cleanRecipe(recipe, { tier, level: 99, earned: recipe.trophies ?? [], owned: OWN_ALL }), b = B();
  const c = { r: heartR(tier), a: r.a, b: r.b, metal: r.metal, lit: LIT[r.lights] };
  nebula(b, r.nebula, 0.5 + tier * 0.17 + 0.5);
  // a piece whose model is here stands solid (hall-models.js), else in its dots
  b.pieces = [];
  const put = (id, dots, p, k, spin = 0) => { if (hallArt.has(id)) b.pieces.push({ id, p, k, spin, a: r.a, b: r.b, metal: r.metal }); else dots(); };
  put(`heart-${r.heart}`, () => HEART[r.heart](b, c), [0, 0, 0], c.r * HEART_K);
  // the heart's plate: a ring of the team's colour under the heart (whose side the hall is on)
  b.ring(0, -c.r * 1.6, 0, c.r * 1.3, 'team', 0, 1, 0);
  const S = frame(b, c, r.frame, tier);
  r.works.slice(0, worksMax(tier)).forEach((w, i) => { const p = S[i % S.length]; put(`work-${w}`, () => WORK[w](b, p, workK(tier), c), p, workK(tier) * WORK_K); });
  // member lights: one per member, lit for each who played today
  const m = Math.max(0, Math.min(30, members | 0)), mr = c.r + 0.12;
  b.light(c.lit || 1); for (let i = 0; i < m; i++) { const a = i / Math.max(1, m) * TAU; b.pt(Math.cos(a) * mr, -0.02, Math.sin(a) * mr, i < on ? 'team' : 'grey', i < on ? 1.3 : 0.8); } b.light(0);
  // the trophy ring
  const tr = r.trophies.slice(0, trophyMax(tier));
  if (tr.length) { const RR = 0.5 + tier * 0.17 + 0.12; b.part([0, 0, 0], -0.08); b.ring(0, -0.25, 0, RR, 'gold', Math.ceil(TAU * RR / 0.05), 0.5);
    tr.forEach((t, i) => { const a = i / tr.length * TAU + 0.4; const p = [Math.cos(a) * RR, -0.25, Math.sin(a) * RR]; put(`trophy-${t}`, () => TROPHY[t](b, p, 0.12, c), p, 0.12 * TROPHY_K, -0.08); }); b.root(); }
  dust(b, r.dust, c, 0.5 + tier * 0.17 + 0.4);
  return b;
}
export const hallModel = (recipe, state) => { const b = hallBuilder(recipe, state); return Object.assign(finishModel(b), { pieces: b.pieces, version: hallArt.version }); };
// a model made before a piece arrived: make it again
export const stale = (m) => m.version !== hallArt.version;

// one piece alone, for the editor's option keys (kept: few kinds, few colours)
const pieces = new Map();
export function pieceModel(kind, key, recipe = {}) {
  const c = { r: 0.5, a: recipe.a ?? 'sky', b: recipe.b ?? 'mint', metal: recipe.metal ?? 'steel', lit: LIT[recipe.lights] ?? 0 };
  const solid = ['heart', 'work', 'trophy'].includes(kind) && hallArt.has(`${kind}-${key}`);
  const id = `${solid ? 'solid ' : ''}${kind}:${key}:${c.a}:${c.b}:${c.metal}:${c.lit}`;
  if (pieces.has(id)) return pieces.get(id);
  const b = B();
  if (solid) b.pieces = [{ id: `${kind}-${key}`, p: [0, 0, 0], k: 0.92, spin: 0, a: c.a, b: c.b, metal: c.metal }];
  else if (kind === 'heart') HEART[key](b, c);
  else if (kind === 'frame') { const S = frame(b, c, key, 3); for (const p of S) b.pt(p[0], p[1], p[2], 'amber', 2); b.light(3).sphere(0, 0, 0, 0.12, c.a, 60, 1).light(0); }
  else if (kind === 'work') WORK[key](b, [0, -0.1, 0], 0.75, c);
  else if (kind === 'trophy') TROPHY[key](b, [0, 0, 0], 0.9, c);
  else if (kind === 'light') { b.light(LIT[key] ?? 0); for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; b.pt(Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6, k % 2 ? c.a : c.b, 2.2); } b.light(0).sphere(0, 0, 0, 0.14, c.a, 40, 1); }
  else if (kind === 'dust') { b.sphere(0, 0, 0, 0.15, c.a, 50, 1); if (key === 'none') b.ring(0, 0, 0, 0.5, 'grey', 40, 0.6); else dust(b, key, c, 0.45); }
  const m = Object.assign(finishModel(b), { pieces: b.pieces ?? [], version: hallArt.version });
  if (pieces.size > 200) pieces.clear();
  pieces.set(id, m);
  return m;
}
