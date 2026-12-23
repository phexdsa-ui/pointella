// Last Man Standing: the space whales of Chill (Phex: "space whales (peaceful)", then "monsters and spacewhales next.
// high quality ones"; docs/lms/model-ships.md). Only to look at so far: no rule knows them, nothing can hit them.
//
//   whalesOf(sys)            a system's pod: [{ id, half, r, ... }], always the same for the same system
//   whaleAt(sys, w, T)       where whale w is at game time T and where it looks: { x, y, dir }
//   drawWhales(g, game, v)   those in sight; v: { S, z, t, W, H } as for the other layers (view.js)
//
// Where they are is a formula of the game clock, like the planets (system.js), so all players of a system see them in
// the same place and nothing is sent or saved.
import { BRAND } from '../../ui/brand.js';
import { drawBeast } from './looks.js';
import { BEASTS } from '../../src/beasts/beasts.js';

const C = BRAND.color, TAU = Math.PI * 2;
const H = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// half its length on the map (choice)
const HALF = { 'whale-calf': 130, whale: 270, 'whale-elder': 400 };
const SPEED = 34;   // world units a second: slower than any fleet

// one grown whale with her calf in every system, an elder in every third (choice)
export function whalesOf(sys) {
  const seed = sys.bodies.reduce((s, b) => s + b.a0, sys.R / 1000), r = sys.R * (0.5 + H(seed) * 0.12), a0 = H(seed + 1) * TAU, turn = H(seed + 2) < 0.5 ? -1 : 1;
  const pod = [   // lap: the calf goes round with her, so they never part
    { id: 'whale', r, a0, turn, seed }, { id: 'whale-calf', r: r - 330 * sys.k, a0: a0 - turn * 170 / r, turn, lap: r, seed: seed + 3 }];
  if (H(seed + 4) < 1 / 3) pod.push({ id: 'whale-elder', r: sys.R * 0.82, a0: a0 + Math.PI, turn: -turn, seed: seed + 5 });
  return pod.map((w) => ({ ...w, half: HALF[w.id] }));
}
// a wide lap round the sun, swinging in and out
export function whaleAt(sys, w, T) {
  const at = (s) => {
    const a = w.a0 + w.turn * s * SPEED / (w.lap ?? w.r), r = w.r + sys.R * 0.05 * Math.sin(a * 5 + (w.id === 'whale-elder' ? 2 : 0));
    return [Math.cos(a) * r, Math.sin(a) * r];
  };
  const [x, y] = at(T), [nx, ny] = at(T + 2);
  return { x, y, dir: Math.atan2(ny - y, nx - x) };
}

const pods = new WeakMap();
export function drawWhales(g, game, v) {
  const { sys } = game; if (!sys) return;
  let pod = pods.get(sys); if (!pod) pods.set(sys, (pod = whalesOf(sys)));
  for (const w of pod) {
    const p = whaleAt(sys, w, game.T), [x, y] = v.S(p.x, p.y), half = w.half * v.z;
    if (half < 4 || x < -half * 1.3 || y < -half * 1.3 || x > v.W + half * 1.3 || y > v.H + half * 1.3) continue;
    drawBeast(g, w.id, x, y, half, C['mood-sky'], p.dir, v.t * BEASTS[w.id].speed + w.seed, 0.16);
    // its song: now and then rings of dots go out from its head
    const f = ((v.t + w.seed * 7) % 11) / 3;
    if (f < 1 && half > 24) {
      const hx = x + Math.cos(p.dir) * half * 0.8, hy = y + Math.sin(p.dir) * half * 0.8;
      for (let k = 0; k < 3; k++) {
        const q = f * 1.4 - k * 0.2; if (q <= 0 || q >= 1) continue;
        g.globalAlpha = (1 - q) * 0.7; g.fillStyle = C['mood-sky']; g.beginPath();
        for (let i = 0; i < 18; i++) { const a = p.dir + (i / 17 - 0.5) * 1.9, d = half * (0.25 + q * 1.1), px = hx + Math.cos(a) * d, py = hy + Math.sin(a) * d, s = Math.max(0.9, half * 0.012); g.moveTo(px + s, py); g.arc(px, py, s, 0, TAU); }
        g.fill(); g.globalAlpha = 1;
      }
    }
  }
}
