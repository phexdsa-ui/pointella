// Last Man Standing: the space whales of Chill, drawn (Phex: "space whales (peaceful)", then "monsters and spacewhales next.
// high quality ones"; docs/lms/whales.md). Where they are and how you feed them: feed.js.
//
//   drawWhales(g, game, v)   those in sight; v: { S, z, t, W, H } as for the other layers (view.js);
//                            v.fed: Map id -> { t0, from } of a meal on its way or just eaten (view.js, 'whaleFed'); v.pick: the one chosen
import { BRAND } from '../../ui/brand.js';
import { drawBeast } from './looks.js';
import { BEASTS } from '../../src/beasts/beasts.js';
import { podOf, whaleAt } from './feed.js';
export { whaleAt, whalesOf } from './feed.js';

const C = BRAND.color, TAU = Math.PI * 2, FLY = 1.5, GLAD = 9;   // seconds a meal flies; how long its thanks last
const song = (v, seed) => ((v.t + seed * 7) % 11) / 3;

export function drawWhales(g, game, v) {
  const { sys } = game; if (!sys) return;
  for (const w of podOf(sys)) {
    const p = whaleAt(sys, w, game.T), [x, y] = v.S(p.x, p.y), half = w.half * v.z, meal = v.fed?.get(w.id), ago = meal ? v.t - meal.t0 : Infinity, glad = ago >= FLY && ago < FLY + GLAD;
    if (ago < FLY) {   // the meal flies from your mothership to its mouth
      const [fx, fy] = v.S(meal.from.x, meal.from.y); g.fillStyle = C[meal.kind === 'gas' ? 'mood-lilac' : 'mood-sky'];
      for (let k = 0; k < 14; k++) { const q = Math.min(1, Math.max(0, ago / FLY * 1.5 - k * 0.035)); if (q <= 0 || q >= 1) continue; const e = q * q * (3 - 2 * q), side = Math.sin(q * Math.PI) * (k % 3 - 1) * 10; g.globalAlpha = 0.9; g.beginPath(); g.arc(fx + (x - fx) * e + side, fy + (y - fy) * e - side, 2.6, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    }
    if (half < 4 || x < -half * 1.3 || y < -half * 1.3 || x > v.W + half * 1.3 || y > v.H + half * 1.3) continue;
    if (v.pick === w.id) { g.fillStyle = C.dot; const n = 32, r = Math.max(18, half * 1.15); for (let i = 0; i < n; i++) { const a = i / n * TAU + v.t * 0.5; g.globalAlpha = i % 8 ? 0.55 : 1; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, i % 8 ? 1.8 : 3, 0, TAU); g.fill(); } g.globalAlpha = 1; }
    drawBeast(g, w.id, x, y, half, C[glad ? 'mood-mint' : 'mood-sky'], p.dir, v.t * BEASTS[w.id].speed + w.seed, 0.16);
    // its song: now and then rings of dots go out from its head; fed, it sings again and again
    const f = glad ? (ago - FLY) % 3 / 3 : song(v, w.seed);
    if (f < 1 && half > 24) {
      const hx = x + Math.cos(p.dir) * half * 0.8, hy = y + Math.sin(p.dir) * half * 0.8;
      for (let k = 0; k < 3; k++) {
        const q = f * 1.4 - k * 0.2; if (q <= 0 || q >= 1) continue;
        g.globalAlpha = (1 - q) * 0.7; g.fillStyle = C[glad ? 'mood-mint' : 'mood-sky']; g.beginPath();
        for (let i = 0; i < 18; i++) { const a = p.dir + (i / 17 - 0.5) * 1.9, d = half * (0.25 + q * 1.1), px = hx + Math.cos(a) * d, py = hy + Math.sin(a) * d, s = Math.max(0.9, half * 0.012); g.moveTo(px + s, py); g.arc(px, py, s, 0, TAU); }
        g.fill(); g.globalAlpha = 1;
      }
    }
  }
}
