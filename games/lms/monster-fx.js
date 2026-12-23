// Last Man Standing: the monsters' attacks as real effects, and the places they live in (docs/beasts.md, "Effects"),
// drawn with fx-gl.js. Like battle-fx.js: screen units (CSS px), no state, all off the time t, so nothing here touches
// the game. Each returns false when it cannot be drawn so (no GPU, none for this one): then dots, or nothing.
//
//   realAttack(g, kind, mx, my, R, fx, fy, t)      a monster's attack on the fleet at (fx, fy), R its body's radius
//   realPlace(g, kind, x, y, h, heading, t)        where it lives, under it; h half its length
//   realIdle(g, kind, x, y, h, heading, t)         what it does while nobody fights it, over it
//   realRage(g, x, y, h, t), realHits(g, x, y, h, fx, fy, t, ships)   its rage; the shots of a fleet landing on it
//   realDeath(g, kind, x, y, R, heading, s), realReturn(g, kind, x, y, h, f)   s seconds after it fell; f 0..1 coming back
//   realKin(g, kind, x, y, r, t, heading)          one of its family, small
//   FX_SIZE[kind]                                  half its length on the map, in the R the map draws it with
import { FX } from './fx-gl.js';
import { TILT } from './ship-art.js';
import { drawBeast } from './looks.js';
import { BEASTS, FEET, UP, headUp, tapAt } from '../../src/beasts/beasts.js';

const ease = (f) => f * f * (3 - 2 * f), part = (f, a, b) => Math.max(0, Math.min(1, (f - a) / (b - a))), lerp = (a, b, f) => a + (b - a) * f;
export const FX_SIZE = Object.freeze({ kraken: 2.5, maw: 1.35 * 1.3, wyrm: 2.9 * 0.75, hive: 2, spider: 2.6, watcher: 2.1 });
const PINK = [255, 92, 196], EMBER = [255, 122, 74], GOLD = [255, 176, 60], GROWTH = [255, 104, 26], MINT = [92, 255, 196], RED = [255, 66, 82], LILAC = [176, 128, 255], ICE = [120, 214, 255];
const H = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

const WYRM_JAWS = [0.64, -0.06, 0.36], MAW_JAWS = [0.3, 0.5, 0];   // on their models
// a point of a model (nose +x, up +y, right-hand side +z, half its length 1) on the screen, from its middle, in half lengths:
// as ship-art.js draws it
const CT = Math.cos(TILT), ST = Math.sin(TILT);
export function onScreenAt([px, py, pz], heading) {
  const c = Math.cos(heading), s = Math.sin(heading), x = px * c - pz * s, z = px * s + pz * c, near = 1 / (1 - (z * ST + py * CT) * 0.16);
  return [x * near, (z * CT - py * ST) * near];
}

const REAL = {
  // the slam: an arm rises, hangs over the fleet, comes down, and the ground breaks
  kraken(g, mx, my, R, fx, fy, t) {
    const n = Math.floor(t / 3), f = (t / 3) % 1, up = ease(part(f, 0.04, 0.34)), down = part(f, 0.46, 0.53) ** 2, back = ease(part(f, 0.76, 0.98));
    const lift = up * (1 - down), D = Math.hypot(fx - mx, fy - my) || 1, ux = (fx - mx) / D, uy = (fy - my) / D, out = up * (1 - back);
    if (f < 0.55) g.glFx({ kind: FX.shadow, x: fx, y: fy, w: R * (1.5 - 0.5 * up), a: up, rgb: PINK });
    const hit = part(f, 0.53, 0.98);
    if (hit > 0 && hit < 1) g.glFx({ kind: FX.shock, x: fx, y: fy, w: R * 2.1, f: hit, t, seed: n % 97, rgb: PINK });
    if (out > 0.02) {
      const x = mx + ux * R * 0.35, y = my + uy * R * 0.3, sway = Math.sin(t * 6) * R * 0.08 * lift;
      const x2 = lerp(x, fx, out) - ux * lift * R * 0.35 + sway, y2 = lerp(y, fy, out) - lift * R * 1.7;   // up on the screen is up in the air
      const cx = lerp(x, (x + fx) / 2, out) - ux * lift * R * 0.7 - sway, cy = Math.min(y, lerp(y, fy, out)) - out * R * (0.55 + lift * 1.75) + down * (1 - back) * R * 0.15;
      g.glFx({ kind: FX.arm, x, y, x2, y2, cx, cy, w: R * 0.36 * (0.5 + 0.5 * out), f: Math.max(lift * 0.6, part(f, 0.5, 0.54) * (1 - part(f, 0.56, 0.8))), t, seed: 4, rgb: PINK });
    }
    const b = part(f, 0.53, 0.74); if (b > 0 && b < 1) g.glFx({ kind: FX.blast, x: fx, y: fy - R * 0.05, w: R * 1.25, f: b, t, seed: n % 89, rgb: PINK, own: 0.55 });
  },
  // the pull: a whirl opens in front of the jaws and drags light and dust off the fleet; now and then it swallows
  maw(g, mx, my, R, fx, fy, t) {
    my -= R * 0.45;   // its throat
    const D = Math.hypot(fx - mx, fy - my), f = (t / 4) % 1, open = Math.min(1, f * 5) * (1 - part(f, 0.86, 1));
    g.glFx({ kind: FX.pull, x: mx, y: my, x2: fx, y2: fy, w: D * 1.3, f: open, t, rgb: EMBER });
    for (let i = 0; i < 4; i++) {   // wreckage torn off the fleet, tumbling in, going up in the throat
      const q = (t * 0.45 + i / 4) % 1, k = q * q, a = Math.atan2(fy - my, fx - mx) + (H(i + 3) - 0.5) * 0.5 + k * 1.5, d = D * (1 - k) + R * 0.2 * k;
      g.glFx({ kind: FX.blast, x: mx + Math.cos(a) * d, y: my + Math.sin(a) * d, w: R * (0.22 + 0.2 * k), f: 0.12 + 0.5 * k, t, seed: i * 7, rgb: EMBER, a: open });
    }
    const gulp = part(f, 0.86, 1); if (gulp > 0) g.glFx({ kind: FX.shock, x: mx, y: my, w: R * 2.4, f: gulp, t, seed: 3, rgb: EMBER });
  },
  // the breath: a stream of flame sweeping over the fleet, fire where it lands
  wyrm(g, mx, my, R, fx, fy, t) {
    { const h = R * 0.75 * 2.9, [px, py] = onScreenAt(WYRM_JAWS, Math.atan2(fy - my, fx - mx)); mx += px * h; my += R * 0.3 + py * h; }
    const f = (t / 3.2) % 1, on = part(f, 0.06, 0.16) * (1 - part(f, 0.84, 0.96)), base = Math.atan2(fy - my, fx - mx), D = Math.hypot(fx - mx, fy - my);
    const turn = Math.sin(t * 1.5) * 0.22, a = base + turn, L = D * 1.25 * (0.35 + 0.65 * on), n = Math.floor(t * 2.2);
    if (f < 0.16) g.glFx({ kind: FX.bolts, x: mx, y: my, w: R * 0.8, f: part(f, 0, 0.1) * (1 - part(f, 0.1, 0.16)), t, rgb: GOLD });
    if (on <= 0) return;
    g.glFx({ kind: FX.flame, x: mx, y: my, x2: mx + Math.cos(a) * L, y2: my + Math.sin(a) * L, w: R * 0.62, t, a: on, rgb: GOLD });
    for (let i = 0; i < 2; i++) { const q = (t * 2.2 + i / 2) % 1, m = n + i * 31; g.glFx({ kind: FX.blast, x: fx + (H(m) - 0.5) * R * 0.9, y: fy + (H(m + 9) - 0.5) * R * 0.7, w: R * 0.62, f: q, t, seed: m % 83, rgb: GOLD, a: on * 0.85 }); }
  },
  // the swarm: wasps peel off, dive, and burst where they sting
  hive(g, mx, my, R, fx, fy, t) {
    const N = 14;
    for (let i = 0; i < N; i++) {
      const q = t * 0.42 + i / N, n = Math.floor(q), f = q - n, s = i * 13 + n * 7, fly = Math.min(1, f / 0.82), to = [fx + (H(s) - 0.5) * R * 1.1, fy + (H(s + 1) - 0.5) * R * 0.9];
      const c = [(mx + fx) / 2 + (H(s + 2) - 0.5) * R * 3, Math.min(my, fy) - R * (0.6 + H(s + 3) * 1.7)];
      const at = (u) => { const e = u * u * (1.6 - 0.6 * u), w = Math.sin(u * 22 + i) * R * 0.07 * (1 - u); return [(1 - e) ** 2 * mx + 2 * (1 - e) * e * c[0] + e * e * to[0] + w, (1 - e) ** 2 * my + 2 * (1 - e) * e * c[1] + e * e * to[1] + w * 0.6]; };
      if (f < 0.82) { const [x, y] = at(fly), [x2, y2] = at(Math.max(0, fly - 0.04)); g.glFx({ kind: FX.wasp, x, y, x2: x2 === x ? x - 1 : x2, y2, w: R * 0.24, t, seed: i, rgb: GOLD, a: Math.min(1, fly * 8) }); }
      else g.glFx({ kind: FX.blast, x: to[0], y: to[1], w: R * 0.5, f: (f - 0.82) / 0.18, t, seed: s % 79, rgb: GOLD, own: 0.35 });
    }
  },
  // the web: it flies out, lands round the fleet and tightens; then venom rains and smokes
  spider(g, mx, my, R, fx, fy, t) {
    const T = t % 4, n = Math.floor(t / 4), f = Math.min(1, T / 0.7), e = ease(f), fade = 1 - part(T, 3.5, 4), tight = part(T, 0.7, 1.3), x = lerp(mx, fx, e), y = lerp(my, fy, e) - Math.sin(f * Math.PI) * R * 0.8;
    if (f < 1) g.glFx({ kind: FX.beam, x: mx, y: my, x2: x, y2: y, w: R * 0.05, f: 0, t, rgb: MINT, a: 0.6 });
    g.glFx({ kind: FX.web, x, y, w: R * (0.35 + 1.25 * e - 0.3 * tight + Math.sin(t * 13) * 0.03 * tight), f: tight, t, seed: n % 5 + t * (1 - f) * 2, rgb: MINT, a: fade });
    if (T > 1.1) for (let i = 0; i < 5; i++) {
      const q = (T - 1.1) * 0.9 + i * 0.37, k = Math.floor(q), u = q - k, s = i * 5 + k * 3 + n, px = fx + (H(s) - 0.5) * R * 1.3, py = fy + (H(s + 1) - 0.5) * R;
      if (u < 0.3) { const h = 1 - u / 0.3; g.glFx({ kind: FX.beam, x: px + h * R * 0.12, y: py - h * R * 1.5 - R * 0.3, x2: px + h * R * 0.05, y2: py - h * R * 1.5, w: R * 0.07, f: 0, t, rgb: MINT, a: fade }); }
      else { g.glFx({ kind: FX.smoke, x: px, y: py - (u - 0.3) * R * 0.5, w: R * 0.6, f: part(u, 0.3, 1), t, seed: s, rgb: MINT, a: fade }); g.glFx({ kind: FX.blast, x: px, y: py, w: R * 0.42, f: part(u, 0.3, 0.75), t, seed: s, rgb: MINT, own: 1, a: fade }); }
    }
  },
  // the beam: lightning gathers in the eye, then it cuts across the fleet and leaves a burning trail
  watcher(g, mx, my, R, fx, fy, t) {
    my -= R * 0.42;   // its eye
    const T = t % 3.5, k = part(T, 1.4, 2.8), D = Math.hypot(fx - mx, fy - my), a0 = Math.atan2(fy - my, fx - mx), at = (q) => { const a = a0 + (q - 0.5) * 0.62; return [mx + Math.cos(a) * D * 1.05, my + Math.sin(a) * D * 1.05]; };
    if (T < 1.5) { g.glFx({ kind: FX.bolts, x: mx, y: my, w: R * 1.9, f: part(T, 0, 1.4), t, rgb: RED }); return; }
    for (let i = 0; i < 9; i++) { const q = i / 8, age = T - 1.4 - q * 1.4; if (age <= 0 || age > 0.75) continue; const [x, y] = at(q); g.glFx({ kind: FX.blast, x, y, w: R * 0.6, f: age / 0.75, t, seed: i * 11, rgb: RED, own: 0.25 }); }
    if (T > 2.9) return;
    const [x2, y2] = at(k), on = Math.min(1, (T - 1.4) * 10) * (1 - part(T, 2.75, 2.9));
    g.glFx({ kind: FX.beam, x: mx, y: my, x2, y2, w: R * 0.34, f: on, t, rgb: RED, a: on });
    g.glFx({ kind: FX.bolts, x: x2, y: y2, w: R * 0.75, f: on, t, rgb: RED, a: on });
  },
};
export function realAttack(g, kind, mx, my, R, fx, fy, t) {
  if (!REAL[kind] || !g.glFxOn?.()) return false;
  REAL[kind](g, mx, my, R, fx, fy, t);
  return true;
}

// ---------- where each one lives: Phex, "they look a bit lost in space ... like the spider should have her feet on
// glowing rifts in the space". Under the monster, h half its length in px, on the ground under it ----------
const GROUND = { kraken: 0.3, maw: 0.45, wyrm: 0.16, hive: 0.26, spider: 0.3, watcher: 0.3 };   // that far below its middle, in h
const PLACE = {
  spider(g, x, y, h, heading, t) {
    const { foot, f } = tapAt(t * BEASTS.spider.speed), run = part(f, UP, UP + 0.4);
    g.glFx({ kind: FX.web, x, y: y + h * 0.3, w: h * 1.12, f: 0.4, t, seed: heading, rgb: MINT, a: 0.34 });
    FEET.forEach((p, i) => { const [px, py] = onScreenAt(p, heading), l = Math.hypot(px, py) || 1; g.glFx({ kind: FX.rift, x: x + px * h, y: y + py * h, x2: x + px * h + (px / l - 0.5 * H(i)) * 10, y2: y + py * h + (py / l + 0.5 * H(i + 4)) * 10, w: h * 0.36, f: i === foot && run < 1 ? Math.max(0.001, run) : 0, t, seed: i * 3 + 1, rgb: MINT }); });
  },
  kraken(g, x, y, h, heading, t) { g.glFx({ kind: FX.tear, x, y, w: h * 1.05, t, seed: 2, rgb: PINK }); },
  maw(g, x, y, h, heading, t) { g.glFx({ kind: FX.disc, x, y, w: h * 2.3, t, seed: 1, rgb: EMBER }); },
  wyrm(g, x, y, h, heading, t) { g.glFx({ kind: FX.nest, x, y, w: h * 1.25, t, rgb: MINT }); },
  hive(g, x, y, h, heading, t) { g.glFx({ kind: FX.growth, x, y, w: h * 1.5, t, seed: 4, rgb: GROWTH }); },
  watcher(g, x, y, h, heading, t) { g.glFx({ kind: FX.stones, x, y, w: h * 1.6, t, seed: 1, rgb: LILAC }); },
};
export function realPlace(g, kind, x, y, h, heading, t) {
  if (!PLACE[kind] || !g.glFxOn?.()) return false;
  PLACE[kind](g, x, kind === 'spider' ? y : y + h * GROUND[kind], h, heading, t);
  return true;
}
// what it does while nobody fights it, drawn over it
const IDLE = {
  // now and then a rock comes loose, drifts round and drops into its jaws, which light up as it swallows
  maw(g, x, y, h, heading, t) {
    const n = Math.floor(t / 9), f = (t / 9) % 1, [px, py] = onScreenAt(MAW_JAWS, heading), jx = x + px * h, jy = y + py * h, u = part(f, 0.5, 0.86), gulp = part(f, 0.84, 0.99);
    if (u > 0 && u < 1) {
      const k = u * u, a = H(n) * 6.28 + u * 2.6, d = h * 1.75 * (1 - k), drop = part(u, 0.8, 1);
      g.glFx({ kind: FX.rock, x: jx + Math.cos(a) * d, y: jy + Math.sin(a) * d * 0.75, w: h * (0.2 - 0.15 * drop), t: t * 1.6, f: part(u, 0.6, 1) * 0.6, seed: n % 53, rgb: EMBER, a: part(u, 0, 0.12) });
    }
    if (gulp > 0 && gulp < 1) g.glFx({ kind: FX.blast, x: jx, y: jy, w: h * 0.42, f: 0.15 + gulp * 0.85, t, seed: n % 41, rgb: EMBER, own: 0.4, a: 0.9 });
  },
  watcher(g, x, y, h, heading, t) { const a = Math.sin(t * 0.35) * 1.5 + 1.4; g.glFx({ kind: FX.light, x, y, x2: x + Math.cos(a) * h * 3.2, y2: y + Math.sin(a) * h * 2.6, w: h * 0.6, t, rgb: RED, a: 0.7 }); },
  wyrm(g, x, y, h, heading, t) { const { up, look } = headUp(t * BEASTS.wyrm.speed); for (let i = 0; i < 3; i++) { const f = (t * 0.3 + i / 3) % 1, [px, py] = onScreenAt([WYRM_JAWS[0] - up * 0.16 + f * 0.3, WYRM_JAWS[1] + up * 0.5 + f * 0.25, WYRM_JAWS[2] + look * 0.14 + (i % 2 - 0.5) * 0.08], heading); g.glFx({ kind: FX.smoke, x: x + px * h, y: y + py * h, w: h * (0.12 + 0.16 * f), f: 0.1 + f * 0.9, t, seed: i * 4, rgb: ICE, a: 0.8 }); } },
  hive(g, x, y, h, heading, t) { for (let i = 0; i < 7; i++) { const at = (u) => { const a = u * (0.7 + H(i) * 0.6) + i * 0.9, r = h * (0.95 + H(i * 5) * 0.55 + Math.sin(u * 1.3 + i) * 0.12); return [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.7]; }, [px, py] = at(t), [x2, y2] = at(t - 0.05); g.glFx({ kind: FX.wasp, x: px, y: py, x2, y2, w: h * 0.1, t, seed: i, rgb: GOLD }); } },
};
export function realIdle(g, kind, x, y, h, heading, t) { if (!IDLE[kind] || !g.glFxOn?.()) return false; IDLE[kind](g, x, y, h, heading, t); return true; }

export function realRage(g, x, y, h, t) { if (!g.glFxOn?.()) return false; g.glFx({ kind: FX.aura, x, y, w: h * 1.35, t, rgb: RED }); return true; }
// shots landing: sparks on the side the fleet is on, more of them from more ships
export function realHits(g, x, y, h, fx, fy, t, ships = 10) {
  if (!g.glFxOn?.()) return false;
  const a = Math.atan2(fy - y, fx - x), n = Math.min(5, 1 + Math.round(ships / 8));
  for (let i = 0; i < n; i++) { const q = t * 1.7 + i / n, k = Math.floor(q), s = i * 17 + k * 5, b = a + (H(s) - 0.5) * 2, d = h * (0.15 + 0.4 * H(s + 1)); g.glFx({ kind: FX.blast, x: x + Math.cos(b) * d, y: y + Math.sin(b) * d * 0.8, w: h * (0.12 + 0.1 * H(s + 2)), f: q - k, t, seed: s % 91, rgb: ICE, own: 0.6, a: 0.6 }); }
  return true;
}
const css = (c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
const COLOUR = { kraken: PINK, maw: EMBER, wyrm: MINT, hive: GROWTH, spider: MINT, watcher: RED };
// its death: it cracks and burns from inside, small bursts over its body, one big one, and smoke drifts off
export function realDeath(g, kind, x, y, R, heading, s) {
  if (!g.glFxOn?.()) return false;
  const h = R * FX_SIZE[kind], rgb = COLOUR[kind], my = kind === 'wyrm' ? y : y - R * 0.3, gone = part(s, 0.95, 1.35);
  if (gone < 1) { g.save(); g.globalAlpha = 1 - gone; drawBeast(g, kind, x + Math.sin(s * 60) * h * 0.012, my, h * (1 + 0.05 * part(s, 0.5, 1)), css(rgb), heading, s * 2, 0.35, true); g.restore(); }
  for (let i = 0; i < 6; i++) { const f = part(s, i * 0.15, i * 0.15 + 0.5); if (f > 0 && f < 1) g.glFx({ kind: FX.blast, x: x + (H(i) - 0.5) * h * 1.1, y: my + (H(i + 7) - 0.5) * h * 0.8, w: h * 0.4, f, t: s, seed: i * 9, rgb, own: 0.3 }); }
  const big = part(s, 0.95, 2.1), wave = part(s, 0.95, 2.3);
  if (wave > 0 && wave < 1) g.glFx({ kind: FX.shock, x, y: my + h * 0.2, w: h * 2.4, f: wave, t: s, seed: 5, rgb });
  if (big > 0 && big < 1) g.glFx({ kind: FX.blast, x, y: my, w: h * 1.9, f: big, t: s, seed: 2, rgb, own: 0.3 });
  for (let i = 0; i < 4; i++) { const f = part(s, 1.05 + i * 0.1, 2.5); if (f > 0 && f < 1) g.glFx({ kind: FX.smoke, x: x + (H(i + 20) - 0.5) * h * 1.3, y: my + (H(i + 30) - 0.5) * h * 0.8 - f * h * 0.3, w: h * 0.8, f, t: s, seed: i * 3, rgb }); }
  return true;
}
// one of its family (a chill boss fight): the same creature, small
export function realKin(g, kind, x, y, r, t, heading) { return !!g.glFxOn?.() && drawBeast(g, kind, x, y, r * FX_SIZE[kind] * 0.62, css(COLOUR[kind]), heading, t * BEASTS[kind].speed * 1.5, 0.2); }
// back in its lair: a cloud opens, light runs out over the ground
export function realReturn(g, kind, x, y, h, f) {
  if (!g.glFxOn?.()) return false;
  const rgb = COLOUR[kind];
  for (let i = 0; i < 5; i++) g.glFx({ kind: FX.smoke, x: x + (H(i) - 0.5) * h * 1.2 * (1 + f), y: y + (H(i + 5) - 0.5) * h * (1 + f), w: h * 1.1, f: 0.1 + f * 0.9, t: f, seed: i * 6, rgb });
  g.glFx({ kind: FX.shock, x, y: y + h * 0.25, w: h * 1.9, f, t: f, seed: 8, rgb });
  return true;
}
