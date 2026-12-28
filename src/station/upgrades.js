// What the ship gains with its level (docs/interior-designer.md, "Fifteen levels"): one entry a level, each something to see on the whole ship.
// Rooms, chairs and docked ships open by their own levels (rooms.js, interiors.js); this is the ship itself.
//
//   const upgrades = createUpgrades({ root, skinOf, dotsOf })    skinOf(list): a solid mesh of the station's skin; dotsOf(fill, size, twinkle): its dots
//     upgrades.set(level, { light, trim })     the hull's own light and trim, as painted
//     upgrades.update(dt, seconds, shown)      they grow in and go again; each is made when it is first wanted
//     upgrades.raise()        the shield comes up (from level 13), stands a while and opens again; reaching its level raises it by itself
//     upgrades.shown                           [levels in the picture]
import * as THREE from 'three';
import { TAU, box, cyl, lathe, torus } from './solids.js';
import { createShield } from './shield.js';
import { HUB, RIM, RING, ROOMS } from './rooms.js';

const DECK = -0.42, out = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r], deg = (a) => -a * 180 / Math.PI, turned = (a) => [0, deg(a), 0];
const round = (n, f, half = 0) => Array.from({ length: n }, (_, k) => f((k + half) / n * TAU, k)).flat();
const outline = (R) => R.line.map(([x, z], i) => { // a thin bar along each side of a room, close to its wall: the name stands further out
  const [u, w] = R.line[(i + 1) % R.line.length], k = 1 + 0.22 / R.reach, c = Math.cos(R.ang), s = Math.sin(R.ang), mx = (x + u) / 2 * k, mz = (z + w) / 2 * k;
  return [box(Math.hypot(u - x, w - z) * k, 0.1, 0.12, 0.02), 'glow', { at: [R.x + mx * c - mz * s, DECK + 0.08, R.z + mx * s + mz * c], turn: turned(R.ang + Math.atan2(w - z, u - x)) }];
});
export const GOLD = '#d9a441', GLOW = '#ffc861';

// words: as the Levels view says it. light: its own colour, else the hull's; gold: turns gold at level 15
export const UPGRADES = {
  2: { words: 'lights along the deck', solid: () => round(5, (a) => [-1, 1].map((q) => [box(RIM - 13.5, 0.05, 0.12, 0.02), 'glow', { at: out(a + q * 0.035, (RIM + 12) / 2 - 0.7, DECK + 0.05), turn: turned(a + q * 0.035) }]), 0.5) },
  3: { words: 'lit ways to the rooms', light: '#9ad0ff', solid: () => Object.values(ROOMS).flatMap((R) => [-0.95, 0.95].map((q) => { const m = (HUB.outer + RING - R.reach) / 2, c = Math.cos(R.ang), s = Math.sin(R.ang); return [box(RING - R.reach - HUB.outer - 0.4, 0.06, 0.14, 0.02), 'glow', { at: [c * m - s * q, 0.05, s * m + c * q], turn: turned(R.ang) }]; })) },
  5: { words: 'the deck in full light', solid: () => [[torus(12.6, 0.09, 110, 6), 'glow', { at: [0, DECK + 0.06, 0] }], [torus(RIM - 0.55, 0.09, 130, 6), 'glow', { at: [0, DECK + 0.06, 0] }]] },
  6: { words: 'a glowing corridor', gold: true, solid: () => [...[HUB.inner, HUB.outer].map((r) => [torus(r, 0.12, 90, 6), 'glow', { at: [0, HUB.rail + 0.02, 0] }]), [torus((HUB.inner + HUB.outer) / 2, 0.16, 90, 6), 'glow', { at: [0, 0.03, 0] }]] },
  7: { words: 'armour round the hull', gold: true, trim: '#66789c', solid: () => round(20, (a) => [[box(1.9, 0.85, 8.6, 0.25), 'light', { at: out(a, RIM + 0.7, DECK - 0.55), turn: turned(a) }], [box(0.1, 0.12, 6, 0.03), 'glow', { at: out(a, RIM + 1.68, DECK - 0.4), turn: turned(a) }]], 0.5) },
  8: { words: 'a light from the lift', gold: true, light: '#6fb0ff', size: 0.2, turn: 0.35, dots: (add, rnd) => { for (let i = 0; i < 1300; i++) { const y = rnd() ** 1.7 * 15, a = i * 0.4 + y * 0.9, r = 0.95 + 0.03 * y; add(...out(a, r, 6.2 + y), 1.5 * (1 - y / 16)); } } },
  9: { words: 'a power ring in the deck', light: '#7fd4ff', size: 0.26, turn: 0.06, dots: (add) => { for (let i = 0; i < 1400; i++) add(...out(i / 1400 * TAU, RIM - 1.05 + Math.sin(i * 1.7) * 0.2, DECK + 0.12), 0.5 + 1.7 * (0.5 + 0.5 * Math.sin(i / 1400 * TAU * 40)) ** 4); } },
  10: { words: 'a second ring round the ship', gold: true, light: '#7fb4ff', solid: () => [[torus(RIM + 3.4, 0.28, 140, 8), 'light', { at: [0, DECK - 0.7, 0] }], [torus(RIM + 3.4, 0.09, 140, 6), 'glow', { at: [0, DECK - 0.38, 0] }], ...round(10, (a) => [[box(2.4, 0.35, 0.7, 0.1), 'light', { at: out(a, RIM + 2.2, DECK - 0.75), turn: turned(a) }]]), ...round(10, (a) => [[box(1.1, 0.8, 2.4, 0.2), 'light', { at: out(a, RIM + 3.4, DECK - 0.6), turn: turned(a) }], [box(0.2, 0.16, 1.6, 0.04), 'glow', { at: out(a, RIM + 3.4, DECK - 0.12), turn: turned(a) }]], 0.5)] },
  11: { words: 'a star over the dome', light: '#b388eb', size: 0.2, dots: (add) => { const R = ROOMS.observ, c = [R.x, R.reach + 2.4, R.z]; for (let q = 0; q < 6; q++) for (let k = 0; k < 16; k++) { const l = k / 16 * (q % 3 ? 1.5 : 2.3), a = q * TAU / 6; add(c[0] + Math.cos(a) * l * 0.6, c[1] + Math.sin(a) * l, c[2] + Math.cos(a) * l * 0.6, 1.8 * (1 - k / 16) + 0.2); } } },
  12: { words: 'relic inlays', light: '#e09a3c', size: 0.13, solid: () => Object.values(ROOMS).flatMap(outline),
    dots: (add) => { for (let k = 0; k < 5; k++) for (let q = -3; q <= 3; q++) for (let i = 0; i < 70; i++) { const r = 13.6 + i * 0.27; if (r > RIM - 2.8) break; add(...out((k + 0.5) / 5 * TAU + q * 0.012 * (1 + i * 0.05) + Math.sin(i * 0.25 + q) * 0.012, r, DECK + 0.06), q ? 0.7 : 1.3); } } },
  13: { words: 'a shield that can be switched on', shield: true, light: '#5ef0d0', goldLight: '#8fd0ff' },
  14: { words: 'the crown deck on the lift', gold: true, light: '#ff8fc4', own: '#ff4fa3', keep: true, size: 0.12, solid: () => [[lathe([[0, 6.9], [4.9, 6.9], [5.3, 6.6], [4.6, 6.2], [1.4, 5.9], [0, 5.9]], 60), 'dark'], [torus(5.2, 0.12, 80, 8), 'light', { at: [0, 6.75, 0] }], [torus(4.4, 0.07, 80, 6), 'glow', { at: [0, 6.95, 0] }], ...round(6, (a) => [[cyl(0.42, 0.7, 20), 'light', { at: out(a, 3, 7.25) }]]), [cyl(1.2, 0.5, 30), 'own', { at: [0, 7.15, 0] }]],
    dots: (add) => { for (let i = 0; i < 800; i++) { const y = 1 - (i + 0.5) / 800, r = Math.sqrt(1 - y * y) * 4.9, a = i * 2.39996; add(Math.cos(a) * r, 6.9 + y * 3.6, Math.sin(a) * r, 0.7); } } },
  15: { words: 'gold, and ten towers', gold: true, solid: () => [[torus(RIM, 0.2, 140, 8), 'light', { at: [0, DECK - 0.3, 0] }], ...round(10, (a) => [[box(0.6, 3.2, 0.9, 0.2), 'light', { at: out(a, RIM + 3.4, 0.9), turn: turned(a) }], [box(0.12, 2.4, 0.24, 0.03), 'glow', { at: out(a, RIM + 3.75, 0.9), turn: turned(a) }]])] },
};
// how far out the ship goes at a level, so all of it is in the picture
export const reachAt = (level) => RIM + (level >= 10 ? 4 : level >= 7 ? 1.7 : 0);
// how strong the hull's own lights are: hardly any at first
export const powerAt = (level) => (level < 2 ? 0.16 : level < 5 ? 0.45 : 1);

export function createUpgrades({ root, skinOf, dotsOf }) {
  const made = new Map(), wanted = Object.keys(UPGRADES).map(Number); let level = 0, came = false, hull = { light: '#408cff', trim: '#7f93bb' }, seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  function make(n) {
    const X = UPGRADES[n], T = { n, X, show: 0, want: 1, solid: null, dots: null, shield: null }; if (X.shield) { T.shield = createShield({ radius: RIM + 1.9, high: 17 }); root.add(T.shield.mesh); } if (X.solid) { T.solid = skinOf(X.solid()); root.add(T.solid); } if (X.dots) { T.dots = dotsOf((add) => X.dots(add, rnd), X.size, X.turn ? 0.35 : 0.2); root.add(T.dots); }
    made.set(n, T); colour(T); return T;
  }
  function colour({ X, solid, dots, shield }) {
    const rich = level >= 15, light = (rich && X.goldLight) || (rich && X.gold && !X.keep ? GLOW : X.light ?? hull.light);
    if (solid) { const c = solid.material.userData.u.uCols.value; c[0].set('#222c44'); c[1].set(rich && X.gold ? GOLD : X.trim ?? hull.trim); c[2].set(X.own ?? hull.light); c[3].set(light); if (!X.light && !(rich && X.gold)) c[3].multiplyScalar(powerAt(level) < 1 ? 0.6 : 1); }
    if (dots) dots.material.uniforms.uCol.value.set(light); shield?.paint(light);
  }
  return {
    made, get shown() { return [...made.values()].filter((T) => T.show > 0.5).map((T) => T.n); },
    get shield() { return made.get(13)?.shield ?? null; }, raise() { this.shield?.raise(); },
    set(l, paint = hull) { came = level > 0 && l > level; level = l; hull = { ...hull, ...paint }; for (const T of made.values()) colour(T); },
    update(dt, seconds, shown, { still = false } = {}) {
      const k = still ? 1 : 1 - Math.exp(-dt * 4);
      for (const n of wanted) {
        const want = n <= level ? 1 : 0; let T = made.get(n); if (!T) { if (!want || shown < 0.01) continue; T = make(n); T.want = came ? 0 : 1; }
        if (T.shield && want > T.want) T.shield.raise(); T.want = want; T.show += (want - T.show) * k; if (Math.abs(want - T.show) < 0.004) T.show = want; const s = T.show * shown;
        if (T.solid) { T.solid.visible = s > 0.01; T.solid.material.userData.u.uShow.value = s; } if (T.shield) { if (!want && T.show === 0) T.shield.drop(); T.shield.update(still ? 0 : dt, seconds, s); } if (T.dots) { T.dots.visible = s > 0.01; T.dots.material.uniforms.uShow.value = s; if (T.X.turn && !still) T.dots.rotation.y = seconds * T.X.turn; }
      }
    },
  };
}
