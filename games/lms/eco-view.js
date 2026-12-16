// Last Man Standing: drawing the chill world's economy (economy.js) in Pointella dots:
// deposits as glinting clusters (ore amber, ice sky, gas lilac, energy coral-gold),
// how full a deposit is as a ring of dots, a mining fleet's beam of dots, and its
// hold as a ring of dots that fills. Plus the resource pills' HTML for the top bar.
//
//   drawDeposits(ctx, g, v)   v: { S(x, y) -> [sx, sy], z, t, W, H }
//   drawCargo(ctx, g, v)      after the fleets
//   resPills(p, bank)         the top bar's HTML: a player's own bank, the team's small
//   RES_COLOUR[kind]

import { BRAND } from '../../ui/brand.js';
import { ECO } from './economy.js';

const C = BRAND.color;
const TAU = Math.PI * 2;
export const RES_COLOUR = Object.freeze({ ore: C['mood-amber'], ice: C['mood-sky'], gas: C['mood-lilac'], energy: C['mood-coral'] });
export const RES_NAME = Object.freeze({ ore: 'ore', ice: 'ice', gas: 'gas', energy: 'energy' });
const hex = (h) => { const v = parseInt(h.slice(1), 16); return [v >> 16 & 255, v >> 8 & 255, v & 255]; };
const rgba = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${Math.max(0, Math.min(1, a))})`;
const H = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const dotP = (g, x, y, r) => { g.moveTo(x + r, y); g.arc(x, y, r, 0, TAU); };
const RGB = Object.fromEntries(Object.entries(RES_COLOUR).map(([k, v]) => [k, hex(v)]));

function glow(g, x, y, r, col, a) {
  if (!(r > 0.5)) return;
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, rgba(col, a)); q.addColorStop(1, rgba(col, 0));
  g.fillStyle = q; g.beginPath(); dotP(g, x, y, r); g.fill();
}

// one deposit: a cluster of dots that glint in turn, by kind
export function drawDeposit(g, x, y, r, kind, t, full = 1, seed = 1) {
  const col = RGB[kind] ?? RGB.ore;
  if (r < 3) { g.fillStyle = rgba(col, 0.9); g.beginPath(); dotP(g, x, y, 2); g.fill(); return; }
  glow(g, x, y, r * 2.4, col, 0.12 + 0.18 * full);
  const n = 22;
  for (let i = 0; i < n; i++) {
    const a = H(i + seed) * TAU + (kind === 'gas' ? t * 0.4 : kind === 'energy' ? t * 0.8 : 0);
    const d = r * Math.sqrt(H(i * 3 + seed)) * (kind === 'gas' ? 1.2 : 1);
    const tw = 0.5 + 0.5 * Math.sin(t * (2 + H(i * 7) * 3) + i);
    g.fillStyle = rgba(col, (0.35 + 0.65 * tw) * (0.4 + 0.6 * full));
    g.beginPath(); dotP(g, x + Math.cos(a) * d, y + Math.sin(a) * d * (kind === 'gas' ? 0.6 : 1), r * (0.08 + 0.1 * H(i * 5 + seed))); g.fill();
  }
  // how full: a ring of dots under it
  const m = 16;
  for (let i = 0; i < m; i++) {
    const a = Math.PI * 0.8 + i / (m - 1) * Math.PI * 1.4, on = i / (m - 1) <= full;
    g.fillStyle = on ? rgba(col, 0.9) : 'rgba(159,176,212,0.3)';
    g.beginPath(); dotP(g, x + Math.cos(a) * r * 1.6, y + Math.sin(a) * r * 1.6, Math.max(1, r * 0.05)); g.fill();
  }
}

export function drawDeposits(g, game, v) {
  const { S, z, t, W, H: Hh } = v;
  for (const d of game.deposits ?? []) {
    const [sx, sy] = S(d.x, d.y), r = 46 * z;
    if (sx < -60 || sy < -60 || sx > W + 60 || sy > Hh + 60) continue;
    drawDeposit(g, sx, sy, Math.max(3, r), d.kind, t, d.amt / d.max, d.id);
  }
}

// mining fleets: a beam of dots to their deposit; every fleet with cargo: its hold as a ring
export function drawCargo(g, game, v) {
  const { S, z, t } = v;
  for (const f of game.fleets) {
    if (f.state === 'home' || f.ships <= 0) continue;
    const [fx, fy] = S(f.x, f.y);
    if (f.state === 'mine') {
      const d = game.eco?.dep(f.dep);
      if (d) {
        const [dx, dy] = S(d.x, d.y), col = RGB[d.kind];
        for (let i = 0; i < 5; i++) {
          const q = (t * 1.5 + i / 5) % 1;
          g.fillStyle = rgba(col, 0.9 * (1 - q * 0.5)); g.beginPath(); dotP(g, dx + (fx - dx) * q, dy + (fy - dy) * q, Math.max(1, 6 * z)); g.fill();
        }
      }
    }
    if (!f.cargo || !f.cargoKind) continue;
    const full = f.cargo / Math.max(1, f.ships * ECO.hold[f.type]), col = RGB[f.cargoKind], r = Math.max(10, 52 * z), n = 18;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + i / n * TAU, on = i / n < full;
      g.fillStyle = on ? rgba(col, 0.95) : 'rgba(159,176,212,0.28)';
      g.beginPath(); dotP(g, fx + Math.cos(a) * r, fy + Math.sin(a) * r, Math.max(1, 4 * z)); g.fill();
    }
  }
}

// the top bar: four pills with a mood dot each (ore, ice, gas, energy)
export function resPills(p, bank) {
  return ['ore', 'ice', 'gas', 'energy'].map((k) => `<span class="pt-chip res" data-res="${k}" title="${RES_NAME[k]}: yours, then your team's"><span class="pt-mood" style="color:${RES_COLOUR[k]}"></span><b>${Math.floor(p[k] ?? 0)}</b><small>${Math.floor(bank?.[k] ?? 0)}</small></span>`).join('');
}
