// Last Man Standing: how the Aerie Guard looks on the map (docs/lms/guard.md): the white and gold ships of the Regal fleet in
// every faction, a gold ring round the one that leads, its five fleets flying round it. Only drawing; guard.js flies them.
//
//   drawGuard(ctx, g, { S, z, t, W, H })   S(x, y): map to screen; z: the zoom; t: seconds
//   guardUnder(g, x, y, r)                 the patrol whose mothership is there (map units), or null
import { ESCORT, guardName } from './guard.js';
import { RULES, TEAMS, effectAt } from './rules.js';
import { TEAM_LOOKS, drawMothership, drawShipHD, drawFlagship, formation } from './looks.js';
import { drawLance, drawMissiles } from './battle-fx.js';
import { dotP, TAU } from '../../src/core/paint2d.js';
import { BRAND } from '../../ui/brand.js';

export const GUARD_FLEET = 'guard';   // ship-art.js: the Regal ships, whatever the team
export const guardUnder = (g, x, y, r) => g.guard?.list.find((q) => Math.hypot(q.x - x, q.y - y) < r) ?? null;

const GOLD = BRAND.color['mood-amber'], INK = BRAND.color.ink;
function ring(g, x, y, r, col, step, size, spin) {
  const n = Math.max(12, Math.round(TAU * r / step)); g.fillStyle = col;
  g.beginPath(); for (let i = 0; i < n; i++) { const a = i / n * TAU + spin; g.moveTo(x + Math.cos(a) * r + size, y + Math.sin(a) * r); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, size, 0, TAU); } g.fill();
}
const COUNT = Object.fromEntries(ESCORT.map((e) => [e.type, Math.round(RULES.cap * RULES.size[e.type])]));

export function drawGuard(g, game, { S, z, t, W, H }) {
  for (const q of game.guard?.list ?? []) {
    const [sx, sy] = S(q.x, q.y), col = TEAMS[q.team].color, far = 420 * z + 40;
    if (sx < -far || sy < -far || sx > W + far || sy > H + far) continue;
    if (62 * z < 6) { g.fillStyle = GOLD; g.beginPath(); dotP(g, sx, sy, 3.6); g.fill(); g.fillStyle = INK; g.beginPath(); dotP(g, sx, sy, 1.6); g.fill(); continue; }   // far out: a gold dot, white in the middle
    const c = Math.cos(q.a), s = Math.sin(q.a), m = q.at ? game.M(q.help) : null, goal = m?.alive ? S(m.x, m.y) : null;
    for (const e of ESCORT) fleet(g, e, sx + (e.x * c - e.y * s) * z, sy + (e.x * s + e.y * c) * z, q.a, col, z, t, goal);
    const r = Math.max(12, 62 * z);
    drawMothership(g, sx, sy, r, t, col, { look: TEAM_LOOKS[q.team], fleet: GUARD_FLEET, heading: q.a, bank: 0 });
    ring(g, sx, sy, Math.max(r * 1.6, 100 * z), GOLD, 8, 1.7, t * 0.15);
    ring(g, sx, sy, Math.max(r * 1.6, 100 * z) + Math.max(5, 12 * z), 'rgba(238,243,255,0.7)', 22, 1.5, -t * 0.1);
    g.font = `500 ${Math.max(10, Math.min(14, r * 0.42))}px Fredoka, system-ui`; g.textAlign = 'center'; g.textBaseline = 'top';
    g.fillStyle = GOLD; g.fillText(guardName(q), sx, sy + Math.max(r * 1.6, 100 * z) + Math.max(5, 12 * z) + 6);
  }
}
// one of its five fleets: the same ships and places in them as a player's (view.js drawFleets)
function fleet(g, e, x, y, a, col, z, t, goal) {
  const big = RULES.size[e.type] ** -0.6, near = Math.min(1, big), ahead = near < 1 ? 9 : 0, n = COUNT[e.type], ss = 5 * z, c = Math.cos(a), s = Math.sin(a);
  const at = [];
  for (let i = 0; i < n; i++) { const [fx, fy] = formation(e.type, i, n), lx = fx * near + ahead, ly = fy * near; at.push([x + (lx * c - ly * s) * z * 1.4, y + (lx * s + ly * c) * z * 1.4, e.type === 'ward' ? a + Math.atan2(ly, lx) + Math.PI / 2 : a]); }
  if (ss < 3) { g.fillStyle = INK; g.beginPath(); for (const [px, py] of at) dotP(g, px, py, 1.3 * big ** 0.5); g.fill(); }
  else for (const part of ['trail', 'hull']) at.forEach(([px, py, h], i) => drawShipHD(g, px, py, ss * 0.65 * big, col, h, e.type, t, i, part, GUARD_FLEET));
  const fs = Math.max(ss * 1.5, Math.min(7.5, z * 25)), fl = e.type === 'ward' ? 0 : Math.min(-28, (e.type === 'dart' ? -21 : -14) - fs * 1.8 / (z * 1.4));
  drawFlagship(g, x + fl * c * z * 1.4, y + fl * s * z * 1.4, fs, col, a, e.flag, t, { fleet: GUARD_FLEET, map: true, bare: ss < 4 });
  if (!goal || z < 0.12) return;
  const fx = effectAt(e.type, t), k = Math.max(0.5, Math.min(1.4, z * 1.6));
  if (e.type === 'lance') drawLance(g, x + c * 24 * z * 1.4, y + s * 24 * z * 1.4, goal[0], goal[1], t + e.y, fx.k, fx.on, BRAND.color['mood-sky'], k);
  else if (e.type === 'dart') drawMissiles(g, x, y, goal[0], goal[1], t, col, k, Math.round(e.y));
}
