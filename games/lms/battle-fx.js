// Last Man Standing: battle animations and boss fights (Phex 2026-12-15: "i need some serious
// battle animations (missilies, energy bursts, ...). especially the monsters. in chill mode the
// monsters also need aid from "family". classic boss fights", then "fine do it" on the mock
// board "Battles and boss fights"). Drawn from that mock. Screen units (CSS px), no state:
// every animation runs off the time t, so nothing here touches the game.
//
//   burst(g, x, y, f, col, R, n, seed)          a dot burst, f 0..1 through it
//   drawMissiles(g, ax, ay, bx, by, t, col, s, seed)   darts: homing missiles, smoke, a burst where they land
//   drawLance(g, ax, ay, bx, by, t, k, on, col, s)     lances: charge dots, then a wavy stream and a ring
//   drawHexShield(g, x, y, R, k, col, s)        wards: a hexagon of dots round the fleet
//   drawTracers(g, ax, ay, bx, by, t, col, s, seed)    a mothership's guns on the fleets round it
//   drawAttack(g, kind, mx, my, R, fx, fy, t)   a monster's attack on the fleet at (fx, fy)
//   drawKin(g, kind, x, y, r, t, tx, ty)        one of a boss's family
//   drawCall(g, x, y, R, f, col, words)         a boss calling its family: a ring of dots and a shout
//   BOSS[kind]                                  { name, call, kin, down } the words for it; down: when it is beaten

import { PARTS } from './monsters.js';
import { t as txt } from '../../ui/text.js';

const { ball, eye, limb, dot, glow, hex, mix, H, ship, maw, C, TAU } = PARTS;
const W = [255, 255, 255];
const lerp = (a, b, f) => a + (b - a) * f;
const ease = (f) => f * f * (3 - 2 * f);
const qp = (a, c, b, f) => [(1 - f) * (1 - f) * a[0] + 2 * (1 - f) * f * c[0] + f * f * b[0], (1 - f) * (1 - f) * a[1] + 2 * (1 - f) * f * c[1] + f * f * b[1]];

// the words (my picks, Phex can change them)
export const BOSS = Object.freeze({
  kraken: { name: txt('THE ELDER KRAKEN'), call: 'KRAKENLINGS!', kin: 'krakenlings', down: txt('The kraken is slain') },
  maw: { name: txt('THE GREAT MAW'), call: txt('LITTLE MAWS!'), kin: txt('little maws'), down: txt('The void maw is shut') },
  wyrm: { name: txt('THE ELDER WYRM'), call: 'WYRMLINGS!', kin: 'wyrmlings', down: txt('The star wyrm has fallen') },
  hive: { name: txt('THE HIVE MOTHER'), call: 'GUARDS!', kin: 'guards', down: txt('The hive is silent') },
  spider: { name: txt('THE BROOD SPIDER'), call: 'SPIDERLINGS!', kin: 'spiderlings', down: txt('The crystal spider is shattered') },
  watcher: { name: txt('THE ALL-SEEING'), call: 'EYES!', kin: txt('floating eyes'), down: txt('The watcher is blind') },
});
const KIN_COL = { kraken: C.lilac, maw: C.coral, wyrm: C.mint, hive: C.amber, spider: C.mint, watcher: C.rose };

export function burst(g, x, y, f, col, R = 30, n = 26, seed = 0) {
  if (f < 0 || f > 1) return;
  glow(g, x, y, R * (0.6 + f), hex(col), 0.5 * (1 - f));
  for (let i = 0; i < n; i++) { const a = i / n * TAU + H(i + seed) * 0.3, d = R * ease(f) * (0.7 + H(i * 3 + seed) * 0.6); dot(g, x + Math.cos(a) * d, y + Math.sin(a) * d, (2.2 * (1 - f) + 0.4) * Math.min(1, R / 20), mix(W, hex(col), f), 1 - f); }
}

// darts: three missiles in the air at a time, each on its own bend
export function drawMissiles(g, ax, ay, bx, by, t, col, s = 1, seed = 0) {
  const A = [ax, ay], B = [bx, by], L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L, ny = (bx - ax) / L;
  for (let k = 0; k < 3; k++) {
    const period = 1.4, q = t + k * 0.47 + seed * 0.13, f = (q % period) / period, ph = Math.floor(q / period);
    const bend = (H(k + ph + seed) - 0.5) * L * 0.8, c = [(ax + bx) / 2 + nx * bend, (ay + by) / 2 + ny * bend];
    const to = [bx + (H(k * 5 + ph) - 0.5) * 30 * s, by + (H(k * 7 + ph) - 0.5) * 30 * s];
    if (f < 0.8) {
      const fly = f / 0.8;
      for (let i = 1; i < 9; i++) { const ff = fly - i * 0.035; if (ff < 0) break; const [x, y] = qp(A, c, to, ff); dot(g, x + (H(i + k) - 0.5) * 3 * s, y + (H(i * 3 + k) - 0.5) * 3 * s, (1 + i * 0.15) * s, mix(hex(C.mute), hex(C.night), i / 9), 0.55 * (1 - i / 9)); }
      const [mx, my] = qp(A, c, to, fly), [px, py] = qp(A, c, to, Math.min(1, fly + 0.02)), a = Math.atan2(py - my, px - mx);
      glow(g, mx, my, 7 * s, hex(col), 0.6);
      for (let i = 0; i < 4; i++) dot(g, mx - Math.cos(a) * i * 2 * s, my - Math.sin(a) * i * 2 * s, (2 - i * 0.35) * s, i ? hex(col) : W, 1);
    } else burst(g, to[0], to[1], (f - 0.8) / 0.2, col, 20 * s, 14, k + seed);
  }
}

// lances: k 0..1 the charge; on = the volley, a stream of dots that lands as a ring
export function drawLance(g, ax, ay, bx, by, t, k, on, col, s = 1) {
  if (!on) {
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + t * 5, d = 16 * s * (1 - k); dot(g, ax + Math.cos(a) * d, ay + Math.sin(a) * d, 1.3 * s, hex(col), k); }
    glow(g, ax, ay, 10 * s * k, hex(col), 0.7 * k);
    return;
  }
  const L = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / L, ny = (bx - ax) / L, n = Math.max(12, Math.min(60, Math.round(L / 6)));
  for (let i = 0; i < n; i++) { const u = i / n, w = Math.sin(u * 30 - t * 40) * 4 * s * (1 - u * 0.5); dot(g, lerp(ax, bx, u) + nx * w, lerp(ay, by, u) + ny * w, 2.2 * s * (1 - u * 0.4), mix(W, hex(col), u), 0.9); }
  burst(g, bx, by, (t * 2.5) % 1, col, 26 * s, 20);
}

// wards: a hexagon of dots; k 0..1 how far it is up
export function drawHexShield(g, x, y, R, k, col, s = 1) {
  if (k <= 0.02) return;
  for (let e = 0; e < 6; e++) for (let i = 0; i < 8; i++) {
    const a0 = e / 6 * TAU, a1 = (e + 1) / 6 * TAU, f = i / 8;
    dot(g, x + lerp(Math.cos(a0), Math.cos(a1), f) * R, y + lerp(Math.sin(a0), Math.sin(a1), f) * R, 1.8 * s, mix(hex(col), W, 0.3), 0.2 + 0.7 * k);
  }
}

// a mothership's guns: amber tracers at the fleets round it
export function drawTracers(g, ax, ay, bx, by, t, col, s = 1, seed = 0) {
  for (let k = 0; k < 3; k++) {
    const f = (t * 1.4 + k * 0.33 + seed * 0.17) % 1, x = lerp(ax, bx, f), y = lerp(ay, by, f) + (k - 1) * 8 * s;
    const dx = (bx - ax), dy = (by - ay), l = Math.hypot(dx, dy) || 1;
    for (let i = 0; i < 4; i++) dot(g, x - dx / l * i * 5 * s, y - dy / l * i * 5 * s, (1.6 - i * 0.25) * s, hex(col), 1 - i * 0.2);
    if (f > 0.9) burst(g, bx, by + (k - 1) * 8 * s, (f - 0.9) / 0.1, col, 10 * s, 8, k + seed);
  }
}

// ---------- each monster's attack, drawn over the monster ----------
const ATTACK = {
  // the slam: an arm rises over the fleet and crashes down, a shockwave of dots
  kraken(g, mx, my, R, fx, fy, t) {
    const f = (t % 3) / 3, lift = f < 0.55 ? ease(f / 0.55) : 1 - ease(Math.min(1, (f - 0.55) / 0.12));
    const tipY = fy - R * lift;
    for (let i = 0; i < 28; i++) { const u = i / 28, c = [(mx + fx) / 2, Math.min(my, tipY) - R * lift - R * 0.3]; const [x, y] = qp([mx - R * 0.5, my], c, [fx, tipY], u); dot(g, x, y, R * 0.16 * (1 - u * 0.7), mix(hex(C.lilac), hex(C.rose), u * u), 0.95); }
    if (f > 0.55 && f < 0.95) {
      const w = (f - 0.55) / 0.4;
      for (let r = 0; r < 3; r++) { const k = w - r * 0.15; if (k <= 0 || k >= 1) continue; for (let i = 0; i < 30; i++) { const a = i / 30 * TAU; dot(g, fx + Math.cos(a) * R * 1.1 * k, fy + Math.sin(a) * R * 0.55 * k, 2 * (1 - k), hex(C.lilac), 1 - k); } }
      burst(g, fx, fy, w * 1.5, C.rose, R * 0.45, 20);
    }
  },
  // the pull: dots spiral from the fleet into the jaws
  maw(g, mx, my, R, fx, fy, t) {
    const a0 = Math.atan2(fy - my, fx - mx), D = Math.hypot(fx - mx, fy - my);
    for (let i = 0; i < 14; i++) { const f = (t * 0.35 + i / 14) % 1, d = lerp(D, R * 0.6, ease(f)), a = a0 + (H(i) - 0.5) * 0.5 + f * f * 3;
      dot(g, mx + Math.cos(a) * d, my + Math.sin(a) * d, 2.2 * (1 - f * 0.5), f > 0.85 ? hex(C.coral) : hex(C.ink), 1 - Math.max(0, f - 0.85) * 6); }
  },
  // the breath: a sweeping cone of fire dots over the fleet
  wyrm(g, mx, my, R, fx, fy, t) {
    const base = Math.atan2(fy - my, fx - mx) + Math.sin(t * 0.9) * 0.4, D = Math.hypot(fx - mx, fy - my) * 1.15;
    for (let i = 0; i < 90; i++) { const f = (H(i) + t * 1.6) % 1, a = base + (H(i * 7) - 0.5) * 0.36 * (0.3 + f), d = f * D;
      dot(g, mx + Math.cos(a) * d, my + Math.sin(a) * d, (3 * (1 - f) + 0.6) * Math.min(1, R / 40), mix(W, mix(hex(C.amber), hex(C.coral), f), Math.min(1, f * 2)), 1 - f * 0.8); }
  },
  // the swarm: drones peel off in waves and dive into the fleet
  hive(g, mx, my, R, fx, fy, t) {
    for (let i = 0; i < 16; i++) { const f = (t * 0.5 + i / 16) % 1, c = [lerp(mx, fx, 0.5) + (H(i) - 0.5) * R * 2.5, Math.min(my, fy) - R - H(i * 3) * R];
      const [x, y] = qp([mx, my], c, [fx + (H(i * 5) - 0.5) * R * 0.6, fy + (H(i * 9) - 0.5) * R * 0.6], ease(Math.min(1, f / 0.85)));
      if (f < 0.85) { const w = Math.sin(t * 40 + i) * 2; dot(g, x, y, 2.2, hex(C.amber), 1); dot(g, x - 2, y - w, 1.2, W, 0.6); dot(g, x + 2, y + w, 1.2, W, 0.6); }
      else burst(g, x, y, (f - 0.85) / 0.15, C.amber, 10, 8, i); }
  },
  // the web: a net of dots flies over the fleet, then venom drips
  spider(g, mx, my, R, fx, fy, t) {
    const T = t % 4, f = Math.min(1, T / 0.8), cx = lerp(mx, fx, ease(f)), cy = lerp(my, fy, ease(f)) - Math.sin(f * Math.PI) * R * 0.7, span = R * (0.3 + f * 0.5);
    for (let r = 1; r <= 3; r++) for (let i = 0; i < 6 * r + 6; i++) { const a = i / (6 * r + 6) * TAU; dot(g, cx + Math.cos(a) * span * r / 3, cy + Math.sin(a) * span * r / 3 * 0.8, 1.2, mix(W, hex(C.mint), 0.4), 0.75); }
    for (let e = 0; e < 8; e++) for (let i = 0; i < 5; i++) { const a = e / 8 * TAU, u = i / 5; dot(g, cx + Math.cos(a) * span * u, cy + Math.sin(a) * span * u * 0.8, 1, W, 0.6); }
    if (f >= 1) for (let i = 0; i < 3; i++) { const d = ((t + i * 0.4) % 1.2) / 1.2; dot(g, fx + (i - 1) * 14, fy - R * 0.4 + d * R, 2.2 * (1 - d * 0.5), hex(C.mint), 1 - d); }
  },
  // the beam: a charge glow, then a sweeping beam of dots
  watcher(g, mx, my, R, fx, fy, t) {
    const T = t % 3.5, charge = Math.min(1, T / 1.5);
    if (T < 1.5) { glow(g, mx, my, R * 1.2 * charge, hex(C.bad), 0.6 * charge); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + t * 3, d = R * 2.2 * (1 - charge); dot(g, mx + Math.cos(a) * d, my + Math.sin(a) * d, 1.6, hex(C.bad), charge); } return; }
    if (T > 2.8) return;
    const k = (T - 1.5) / 1.3, a = Math.atan2(fy - my, fx - mx) + (k - 0.5) * 0.5, L = Math.hypot(fx - mx, fy - my) * 1.2;
    for (let i = 0; i < 60; i++) { const u = i / 60, j = Math.sin(u * 40 - t * 50) * 3; for (const off of [-4, 0, 4]) dot(g, mx + Math.cos(a) * L * u - Math.sin(a) * (off + j), my + Math.sin(a) * L * u + Math.cos(a) * (off + j), off ? 1.5 : 2.4, off ? hex(C.bad) : W, 1 - u * 0.3); }
    burst(g, mx + Math.cos(a) * L * 0.8, my + Math.sin(a) * L * 0.8, (t * 4) % 1, C.bad, 16, 12);
  },
};
export function drawAttack(g, kind, mx, my, R, fx, fy, t) { (ATTACK[kind] ?? ATTACK.kraken)(g, mx, my, R, fx, fy, t); }

// ---------- a boss's family ----------
const KIN = {
  kraken(g, x, y, r, t, tx, ty) { for (let k = 0; k < 4; k++) limb(g, x, y + r * 0.3, Math.PI * 0.3 + k * 0.4, r * 1.6, 8, t, k, C.lilac, r * 0.18, { tip: C.rose, wave: 0.3 }); ball(g, x, y, r * 0.7, C.lilac, t, { veins: C.rose }); eye(g, x, y, r * 0.3, C.rose, tx, ty); },
  maw(g, x, y, r, t, tx, ty) { maw(g, x, y, r * 0.8, t, tx, ty); },
  wyrm(g, x, y, r, t) { for (let i = 0; i < 10; i++) { const u = t * 2 - i * 0.3; dot(g, x + Math.sin(u) * r * 1.2, y + Math.sin(u * 2) * r * 0.5, r * 0.22 * (1 - i / 14), mix(hex(C.mint), hex(C.sky), i / 10), 0.9); } },
  hive(g, x, y, r, t, tx, ty) { ball(g, x, y, r * 0.6, C.coral, t, { squash: 0.9 }); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) dot(g, x + s * (r * 0.6 + i * 2), y - r * 0.2 - Math.abs(Math.sin(t * 30)) * i, 1.3, W, 0.6); eye(g, x - r * 0.15, y - r * 0.1, r * 0.14, C.bad, tx, ty); eye(g, x + r * 0.15, y - r * 0.1, r * 0.14, C.bad, tx, ty); },
  spider(g, x, y, r, t) { for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + Math.sin(t * 6 + k) * 0.2; for (let i = 1; i <= 4; i++) dot(g, x + Math.cos(a) * r * i * 0.3, y + Math.sin(a) * r * i * 0.25, Math.max(0.8, r * 0.07), hex(C.mint), 0.9); } ball(g, x, y, r * 0.4, C.mint, t); },
  watcher(g, x, y, r, t, tx, ty) { eye(g, x, y + Math.sin(t * 2) * r * 0.2, r * 0.45, C.lilac, tx, ty, Math.max(0, Math.sin(t * 1.3) - 0.96) * 25); },
};
export function drawKin(g, kind, x, y, r, t, tx = x, ty = y + r * 3) {
  if (r < 3) { dot(g, x, y, Math.max(1.2, r), hex(KIN_COL[kind] ?? C.lilac), 0.9); return; }
  (KIN[kind] ?? KIN.kraken)(g, x, y, r, t, tx, ty);
}

// a boss calling its family: a ring of dots flies out, the shout over it
export function drawCall(g, x, y, R, f, col, words) {
  for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; dot(g, x + Math.cos(a) * R * (1.2 + f * 2.5), y + Math.sin(a) * R * (1.2 + f * 2.5), 2.4 * (1 - f), hex(col), 1 - f); }
  if (words) { g.fillStyle = `rgba(${hex(col).join(',')},${1 - f * f})`; g.font = `400 ${Math.max(12, Math.min(22, R * 0.4))}px Bungee, Fredoka, system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(words, x, y - R * 2.2 - f * 20); }
}
