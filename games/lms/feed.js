// Last Man Standing: the space whales' rules: where they swim and how you feed them (docs/lms/whales.md; Chill only, no drawing: that is whales.js).
// Phex's roadmap: "feed the whales".
//
//   whalesOf(sys)            a system's pod: [{ id, half, r, ... }], always the same for the same system
//   whaleAt(sys, w, T)       where whale w is at game time T and where it looks: { x, y, dir }
//   whaleUnder(g, x, y, r)   the whale within r of a spot, or null
//   FEED                     { n: what one meal takes, kinds: of which resource, the first you have, full: seconds until it is hungry again }
//   mealOf(p)                the resource your bank would give now, or null
//   installFeed(g, { ev })   g.feed(pid, id); event 'whaleFed' { pid, team, id, kind, n, x, y }. p.fed: { id: when it is hungry again, for you }
//
// Where they are is a formula of the game clock, like the planets (system.js), so all players of a system see them in
// the same place and nothing is sent or saved. Nothing can hit them.
import { H } from '../../src/core/paint2d.js';
import { t as txt } from '../../ui/text.js';

const TAU = Math.PI * 2;
// half its length on the map (choice)
const HALF = { 'whale-calf': 130, whale: 270, 'whale-elder': 400 };
const SPEED = 34;   // world units a second: slower than any fleet
export const WHALES = Object.freeze({ 'whale-calf': txt('Whale calf'), whale: txt('Space whale'), 'whale-elder': txt('Old whale') });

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
export function podOf(sys) { let pod = pods.get(sys); if (!pod) pods.set(sys, (pod = whalesOf(sys))); return pod; }
export function whaleUnder(g, x, y, slack = 0) {
  if (!g.sys) return null; let best = null, bd = Infinity;
  for (const w of podOf(g.sys)) { const p = whaleAt(g.sys, w, g.T), d = Math.hypot(p.x - x, p.y - y) - Math.max(w.half * 0.8, slack); if (d < 0 && d < bd) { bd = d; best = w; } }
  return best;
}

// they live in gas clouds, and ice will do: every system has one or the other. All choices.
export const FEED = Object.freeze({ n: 20, kinds: Object.freeze(['gas', 'ice']), full: 600 });
export const mealOf = (p) => FEED.kinds.find((k) => (p?.[k] ?? 0) >= FEED.n) ?? null;
export function installFeed(g, { ev }) {
  g.feed = (pid, id) => {
    const p = g.P(pid), no = (why) => ({ ok: false, why }), w = g.sys && podOf(g.sys).find((q) => q.id === id);
    if (!p?.pts || p.away || !w) return no(txt('not here'));
    if ((p.fed[id] ?? 0) > g.T) return no(txt('It is full: hungry again in {n} min', { n: Math.ceil((p.fed[id] - g.T) / 60) }));
    const kind = mealOf(p); if (!kind) return no(txt('A whale eats {n} gas or {n} ice, and you have too little of both', { n: FEED.n }));
    p[kind] -= FEED.n; p.fed = { ...p.fed, [id]: g.T + FEED.full };
    const at = whaleAt(g.sys, w, g.T); ev({ type: 'whaleFed', pid, team: p.team, id, kind, n: FEED.n, x: at.x, y: at.y });
    return { ok: true, kind, n: FEED.n };
  };
}
