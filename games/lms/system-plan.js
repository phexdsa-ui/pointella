// Last Man Standing: what a galaxy system holds inside, from its galaxy entry and its seed. No DOM: the
// galaxy map draws it (galaxy-view.js) and the system's world is built from it (system.js), so the two match
// (Phex 2026-12-19: "map and system content should match. aka generate some matching inners").
//
//   planOf(s)   { star, planets: [{ orb, size, look, ringed, moons, a0, sp }], belts: [main, ...extra],
//                 cloud: [[u, v, w], ...], tilt, spin }
//   orb and belts are shares of the system's room (0 the star, 1 its edge); size too (a planet's radius);
//   look is a mood name (stars.js LOOK); sp the map's turning speed (below 0: the other way round).
//   Every system has a main belt (the world's two turning bands need one); a double belt or rubble adds rings.

const TAU = Math.PI * 2;
const LOOKS = {
  frozen: ['sky', 'ink', 'peri'],
  molten: ['coral', 'amber', 'rose'],
  any: ['mint', 'sky', 'amber', 'peri', 'coral', 'lilac'],
};
const cache = new Map();

export function planOf(s) {
  const key = `${s.seed}|${s.layout}|${s.star}|${s.heart ? 1 : 0}`;
  let d = cache.get(key);
  if (d) return d;
  let q = (s.seed >>> 0) % 2147483646 + 1;
  const rnd = () => (q = (q * 16807) % 2147483647) / 2147483647;
  const L = s.layout;
  const n = s.heart ? 0 : L === 'lonely' ? 1 : L === 'crowded' ? 6 + Math.floor(rnd() * 3) : L === 'rubble' ? 2 : 3 + Math.floor(rnd() * 3);
  const look = LOOKS[L] ?? LOOKS.any;
  const planets = [];
  for (let i = 0; i < n; i++) {
    const orb = L === 'lonely' ? 0.6 : 0.3 + 0.62 * (i + 0.5 + (rnd() - 0.5) * 0.4) / n;
    planets.push({ orb, size: L === 'lonely' ? 0.16 : 0.035 + rnd() * 0.05, look: look[Math.floor(rnd() * look.length)], a0: rnd() * TAU,
      sp: 0.25 / Math.sqrt(orb) * (rnd() < 0.15 ? -1 : 1), ringed: rnd() < 0.25, moons: Math.floor(rnd() * rnd() * 4) });
  }
  let belts = L === 'double' ? [0.5, 0.8] : L === 'rubble' ? [0.45, 0.62, 0.78] : L === 'classic' || L === 'crowded' ? [0.55 + rnd() * 0.2] : L === 'frozen' ? [0.85] : [];
  const cloud = [];
  if (L === 'nebula' || s.heart) for (let i = 0; i < 70; i++) { const a = rnd() * TAU, rr = Math.sqrt(rnd()) * 0.95; cloud.push([Math.cos(a) * rr, Math.sin(a) * rr * 0.75, rnd()]); }
  const tilt = 0.55 + rnd() * 0.3, spin = rnd() * TAU;
  // a main belt everywhere (choice): where the layout has none, a thin one between the planets
  if (!belts.length) belts = [0.5 + rnd() * 0.12];
  // the main belt is two turning bands with a corridor: keep the planets' orbits clear of it (the world's room)
  for (const p of planets) { const dm = p.orb - belts[0]; if (Math.abs(dm) < 0.12) p.orb = Math.min(0.95, Math.max(0.24, belts[0] + (dm < 0 ? -0.12 : 0.12))); }
  d = Object.freeze({ star: s.star, planets, belts, cloud, tilt, spin, heart: !!s.heart });
  cache.set(key, d);
  return d;
}
