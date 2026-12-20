// Last Man Standing: Rift Breach's map objects as 3D models of dots, like the structures
// (struct-art.js; Phex: "i assume the maps object quality is on latest level (like structures)"):
// the rift anchor by level (a turning crystal on a plate; level 1 a sky dome, 2 a turret, 3 a mending
// ring and a yard) and the HQ, shielded or breached. Mock: docs/mocks/lms/rift-breach-models.jpg.
//
//   riftModel(key)   'rb-anchor-0' .. 'rb-anchor-3', 'rb-hq', 'rb-hq-breached': the model, made once
//   drawStruct       (struct-art.js) draws it; view.team gives the team colour as [r, g, b]
//
// Art: its own colours and light (brand.md: art keeps its own).

import { dotBuilder as B, addModels, structModel, drawStruct } from './struct-art.js';

const TAU = Math.PI * 2;
const H = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

// ---------- the rift anchor, by level ----------
function anchorBase(b, lv) {
  // ground plate: an octagon of hull dots, steps, the capture ring in team colour
  b.prism(0, -0.9, -0.8, 0, 0.5, 8, 'hull', Math.PI / 8, 0.44, 1);
  b.prism(0, -0.8, -0.74, 0, 0.44, 8, 'steel', Math.PI / 8, 0.36, 0);
  b.light(1); for (let k = 0; k < 64; k++) { const a = k / 64 * TAU; b.pt(Math.cos(a) * 0.92, -0.9, Math.sin(a) * 0.92, 'team', k % 4 ? 0.9 : 1.8); } b.light(0);
  // three claws holding the crystal
  for (let k = 0; k < 3; k++) { const a = k / 3 * TAU + 0.3; b.seg([Math.cos(a) * 0.36, -0.74, Math.sin(a) * 0.36], [Math.cos(a) * 0.26, -0.2, Math.sin(a) * 0.26], 'steel', 0.016, 1.1).seg([Math.cos(a) * 0.26, -0.2, Math.sin(a) * 0.26], [Math.cos(a) * 0.12, 0.05, Math.sin(a) * 0.12], 'steel', 0.016, 1.1); }
  // the rift crystal: a long diamond of lilac dots, turning, a rose heart
  b.part([0, 0.15, 0], 0.6);
  const top = [0, 0.85, 0], bot = [0, -0.45, 0], mid = (a) => [Math.cos(a) * 0.17, 0.15, Math.sin(a) * 0.17];
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.seg(top, mid(a), 'lilac', 0.016, 1.1).seg(mid(a), bot, 'lilac', 0.016, 1.1).seg(mid(a), mid(a + TAU / 6), 'lilac', 0.02, 0.9); }
  b.light(3).sphere(0, 0.15, 0, 0.07, 'rose', 60, 1.5).light(0);
  for (let i = 0; i < 90; i++) { const y = -0.4 + H(i) * 1.2, r = 0.14 * (1 - Math.abs(y - 0.15) / 0.75); const a = H(i + 3) * TAU; b.pt(Math.cos(a) * r, y, Math.sin(a) * r, i % 3 ? 'lilac' : 'rose', 0.6); }
  b.root();
  // level pips on the plate
  b.light(3); for (let l = 0; l < 3; l++) { const a = -Math.PI / 2 + (l - 1) * 0.5; b.sphere(Math.cos(a) * 0.62, -0.74, Math.sin(a) * 0.62, 0.05, l < lv ? 'team' : 'grey', 30, l < lv ? 1.6 : 0.8); } b.light(0);
  if (lv >= 1) { // a ward: a dome of sky dots over it (taking it lasts longer)
    b.light(3).sphere(0, -0.8, 0, 0.98, 'sky', 900, 0.45, true).light(0);
  }
  if (lv >= 2) { // a turret on the plate
    const x = 0.5, z = 0.18; b.prism(x, -0.8, -0.62, z, 0.12, 6, 'steel', 0, 0.1, 1);
    b.part([x, -0.55, z], 0.6); b.box(x - 0.08, -0.62, z - 0.07, x + 0.08, -0.5, z + 0.07, 'hull', 0.8);
    for (const o of [-0.035, 0.035]) for (let i = 0; i <= 26; i++) b.pt(x + 0.08 + i * 0.012, -0.56 + i * 0.004, z + o, 'amber', 1);
    b.root();
  }
  if (lv >= 3) { // mending: a mint torus with motes rising, a small yard arm
    b.part([0, -0.55, 0], 0.5).torus(0, -0.55, 0, 0.7, 0.03, 'mint', 140, 6, 0.8);
    b.light(3); for (let i = 0; i < 70; i++) { const a = H(i) * TAU, r = 0.6 + H(i + 9) * 0.2; b.pt(Math.cos(a) * r, -0.5 + H(i + 4) * 0.6, Math.sin(a) * r, 'mint', 1.1); } b.light(0).root();
    const x = -0.52, z = 0.2; b.lattice(x, z, -0.8, -0.35, 0.06, 0.04, 'steel', 4); b.seg([x, -0.35, z], [x - 0.25, -0.35, z - 0.1], 'steel').box(x - 0.34, -0.45, z - 0.16, x - 0.2, -0.38, z - 0.04, 'mint', 0.8);
  }
  return b;
}

// ---------- the HQ ----------
function hq(breached) {
  const b = B();
  b.prism(0, -0.95, -0.75, 0, 0.82, 6, 'hull', 0, 0.78, 2);
  b.prism(0, -0.75, -0.4, 0, 0.62, 6, 'steel', 0, 0.52, 3);
  b.prism(0, -0.4, -0.1, 0, 0.4, 6, 'hull', 0, 0.3, 2);
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; b.prism(Math.cos(a) * 0.78, -0.95, -0.6, Math.sin(a) * 0.78, 0.07, 6, 'steel', 0, 0.06, 1); b.light(1).pt(Math.cos(a) * 0.78, -0.56, Math.sin(a) * 0.78, 'team', 2.4).light(0); }
  b.light(3).sphere(0, 0.05, 0, 0.2, 'amber', 260, 1.2).light(0);
  b.lattice(0, 0, -0.1, 0.62, 0.08, 0.03, 'steel', 6); b.light(1).sphere(0, 0.66, 0, 0.05, 'team', 30, 2).light(0);
  for (const k of [0, 1]) { const a = k * Math.PI + 0.5, x = Math.cos(a) * 0.5, z = Math.sin(a) * 0.5; b.part([x, -0.32, z], 0.5 * (k ? 1 : -1)); b.prism(x, -0.4, -0.28, z, 0.13, 6, 'steel', 0, 0.1, 1); for (const o of [-0.04, 0.04]) for (let i = 0; i <= 30; i++) b.pt(x + i * 0.014 * (k ? -1 : 1), -0.32 + i * 0.006, z + o, 'amber', 1); }
  b.root();
  if (!breached) b.light(3).sphere(0, -0.95, 0, 1.12, 'sky', 1500, 0.5, true).light(0);
  else {
    // the shield in pieces, rose cracks, the capture ring filling
    for (let i = 0; i < 1500; i++) { const y = 1 - (i + 0.5) / 1500 * 2; if (y < 0) continue; const rr = Math.sqrt(1 - y * y), a = i * 2.39996; if (Math.sin(a * 3 + y * 7) > 0.1) continue; b.pt(Math.cos(a) * rr * 1.12, -0.95 + y * 1.12, Math.sin(a) * rr * 1.12, H(i) > 0.8 ? 'rose' : 'sky', 0.5); }
    b.light(1); let p = [0, 0.17, 0.95]; for (let s = 0; s < 6; s++) { const q = [p[0] + (H(s) - .5) * .35, p[1] - 0.17, p[2] - 0.03]; b.seg(p, q, 'rose', 0.015, 1.2); p = q; } b.light(0);
    for (let k = 0; k < 120; k++) { const a = -Math.PI / 2 + k / 120 * TAU * 0.4; b.pt(Math.cos(a) * 1.25, -0.95, Math.sin(a) * 1.25, 'rose', 1.6); }
  }
  return b;
}

addModels({
  'rb-anchor-0': () => anchorBase(B(), 0), 'rb-anchor-1': () => anchorBase(B(), 1),
  'rb-anchor-2': () => anchorBase(B(), 2), 'rb-anchor-3': () => anchorBase(B(), 3),
  'rb-hq': () => hq(false), 'rb-hq-breached': () => hq(true),
});
export const RIFT_MODELS = Object.freeze(['rb-anchor-0', 'rb-anchor-1', 'rb-anchor-2', 'rb-anchor-3', 'rb-hq', 'rb-hq-breached']);
export const riftModel = (key) => structModel(key);
export { drawStruct };
