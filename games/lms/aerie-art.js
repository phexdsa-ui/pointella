// Last Man Standing: the Aerie's great ring station in its own system, a 3D model of dots like the
// structures (struct-art.js) until its textured model is there (ship-art.js, made in Blender): a wide turning ring on spokes round a tall spire, the Merc dock as a long pier
// off the ring with six berths, a captain's mothership moored at each (Phex: "blue a huge system intended for
// more in the future", "called mercs. belongs in the aerie"; mock docs/mocks/lms/mercs.jpg, "The Merc dock").
// Tapped, it opens the Mercs page on its Dock tab (ui.js). Opposite the dock stands the teleporter's arch (wings.md
// step 3b): from here to your Wing halls and back for nothing (travel.js teleportOf).
//
//   drawAerie(g, game, { S, z, t, W, H })   draws game.station (rules.js: in your Aerie) on the map's canvas
//   AERIE_MODEL                             the model's key ('aerie')
//
// Art: its own colours and light (brand.md: art keeps its own); the team ring takes the Aerie's team.

import { dotBuilder as B, addModels, structModel, drawStruct } from './struct-art.js';
import { TEAMS } from './rules.js';
import { drawPlace } from './looks.js';

const TAU = Math.PI * 2;
const H = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const AERIE_MODEL = 'aerie';
export const AERIE_DIR = 2.2;   // in 3D it stands still (choice), its pier to the lower right, where the map writes MERC DOCK

function aerie() {
  const b = B();
  // the spire: a lattice mast through a blue core, lights to the tip
  b.lattice(-0.18, 0, -0.5, 0.55, 0.06, 0.02, 'steel', 10);
  b.light(3).sphere(-0.18, -0.05, 0, 0.13, 'sky', 220, 1.2).light(0);
  b.light(1); for (let k = 0; k < 5; k++) b.pt(-0.18, -0.4 + k * 0.22, 0.04, k % 2 ? 'amber' : 'team', 1.6); b.pt(-0.18, 0.6, 0, 'team', 3); b.light(0);
  // the great ring, turning slowly on its spokes
  b.part([-0.18, -0.05, 0], 0.08).torus(-0.18, -0.05, 0, 0.62, 0.035, 'steel', 220, 8, 0.7).ring(-0.18, -0.05, 0, 0.58, 'hull', 0, 0.6);
  for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; b.seg([-0.18 + Math.cos(a) * 0.13, -0.05, Math.sin(a) * 0.13], [-0.18 + Math.cos(a) * 0.58, -0.05, Math.sin(a) * 0.58], 'soft', 0.022, 0.6); }
  b.light(1); for (let k = 0; k < 36; k++) { const a = k / 36 * TAU; b.pt(-0.18 + Math.cos(a) * 0.67, -0.03, Math.sin(a) * 0.67, k % 3 ? 'sky' : 'team', 1.5); } b.light(0);
  // the empty build plates for what comes later (wings.md): small dark pads on the ring
  for (let k = 0; k < 5; k++) { const a = TAU * (0.35 + k * 0.12); b.poly(-0.18 + Math.cos(a) * 0.62, -0.06, Math.sin(a) * 0.62, 0.07, 6, 'dark', 0, 0.7); }
  // the teleporter (wings.md step 3b): a tall arch on the ring opposite the dock, a ring of the team's lights in it
  // (Phex: "it will have a teleporter to the clans home system")
  b.light(3); for (let k = 0; k <= 24; k++) { const a = k / 24 * Math.PI; b.pt(-0.8, -0.05 + Math.sin(a) * 0.2, Math.cos(a) * 0.14, k % 3 ? 'steel' : 'sky', 1.4); }
  for (let k = 0; k < 18; k++) { const a = k / 18 * TAU; b.pt(-0.8, 0.05 + Math.sin(a) * 0.08, Math.cos(a) * 0.08, 'team', 1.1); } b.light(0);
  b.root();
  // the Merc dock: a long pier off the ring towards +x, six berths, a merc mothership at each
  b.seg([0.44, -0.05, 0], [1, -0.05, 0], 'steel', 0.014, 1.1).seg([0.44, -0.08, 0], [1, -0.08, 0], 'hull', 0.02, 0.7);
  b.light(1); for (let i = 0; i <= 14; i++) b.pt(0.44 + i * 0.04, -0.02, 0, i % 2 ? 'amber' : 'sky', 1.1); b.light(0);
  for (let k = 0; k < 6; k++) {
    const x = 0.52 + (k >> 1) * 0.2, z = k % 2 ? 0.2 : -0.2;
    b.seg([x, -0.05, 0], [x, -0.05, z * 0.6], 'steel', 0.02, 0.8);
    b.torus(x, -0.05, z, 0.075, 0.012, 'steel', 40, 4, 0.6);
    // the captain's mothership: a small hull disc with a team-coloured core and an amber band (mercs.md looks)
    b.sphere(x, -0.02, z, 0.045, 'hull', 60, 0.9);
    b.light(3).pt(x, -0.02, z, 'team', 2.2).light(0);
    for (let q = 0; q < 10; q++) { const a = q / 10 * TAU; b.pt(x + Math.cos(a) * 0.065, -0.02, z + Math.sin(a) * 0.065, q % 2 ? 'amber' : 'steel', 0.8); }
  }
  // dust of the dock's lights drifting
  for (let i = 0; i < 40; i++) b.pt(0.4 + H(i) * 0.65, -0.05 + (H(i + 7) - 0.5) * 0.08, (H(i + 3) - 0.5) * 0.5, 'soft', 0.4);
  return b;
}
addModels({ [AERIE_MODEL]: aerie });

const hexRgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const dotP = (g, x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };

export function drawAerie(g, game, { S, z, t, W, H: Ht }) {
  const st = game.station; if (!st) return;
  const [sx, sy] = S(st.x, st.y), r = st.r * z, col = TEAMS[st.team]?.color ?? '#5ef0a0';
  if (sx < -r * 2 || sy < -r * 2 || sx > W + r * 2 || sy > Ht + r * 2) return;
  if (r > 9 && drawPlace(g, AERIE_MODEL, sx, sy, r * 1.05, col, AERIE_DIR)) { /* in 3D (docs/lms/model-ships.md, "The Aerie"); until its model is there, with ?ships=0 and far out: dots */ }
  else if (r > 26) {
    const w = r * 2.6;
    g.save(); g.translate(sx - w / 2, sy - w / 2);
    drawStruct(g, structModel(AERIE_MODEL), w, w, t * 0.5, { pitch: 0.45, zoom: 0.95, step: r > 120 ? 1 : r > 60 ? 2 : 3, team: hexRgb(col), dot: Math.max(0.8, w / 340) });
    g.restore();
  } else {   // far out: a blue disc in a ring of the team's colour
    g.fillStyle = 'rgba(79,209,255,0.9)'; g.beginPath(); dotP(g, sx, sy, Math.max(3, r * 0.4)); g.fill();
  }
  // its ring on the map: dotted, the team's colour, turning
  const n = Math.max(18, Math.min(140, Math.round(TAU * r / 12)));
  g.fillStyle = col; g.globalAlpha = 0.7; g.beginPath();
  for (let k = 0; k < n; k++) { const a = k / n * TAU + t * 0.04; dotP(g, sx + Math.cos(a) * r * 1.15, sy + Math.sin(a) * r * 1.15, Math.max(1, r / 160)); }
  g.fill(); g.globalAlpha = 1;
}
