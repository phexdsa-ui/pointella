// What the bodies of a star system look like, for the game's map (stars.js, world-gl.js) and the System designer (system-space.js),
// so both show the same worlds. The drawing itself: src/engine/worlds.js. No DOM, no three.js.
import { KINDS } from '../../src/engine/worlds.js';
import { SPACES } from '../../src/engine/space.js';
import { H } from '../../src/core/paint2d.js';
import { OWN_SKIES } from './own-skies.js';

// what a belt is made of: a and b its two colours, haze the glow of its dust, n the number of its shape and light in ROCK, more: how many
// rocks and how much dust against stone. A comet has two tails (gas straight from the star, dust that stays behind) of so much strength
export const BELT_LOOK = {
  stone: { n: 0, a: [0.62, 0.54, 0.43], b: [0.86, 0.68, 0.42], haze: [0.75, 0.6, 0.38], more: [1, 1] }, ice: { n: 1, a: [0.6, 0.82, 1], b: [0.92, 0.98, 1], haze: [0.4, 0.7, 1], more: [1, 1.2] }, iron: { n: 2, a: [0.42, 0.45, 0.52], b: [0.72, 0.48, 0.36], haze: [0.5, 0.45, 0.5], more: [1.1, 0.6] },
  crystal: { n: 3, a: [0.72, 0.45, 1], b: [0.4, 0.9, 1], haze: [0.62, 0.4, 1], more: [0.8, 1] }, ember: { n: 4, a: [0.3, 0.2, 0.18], b: [1, 0.42, 0.1], haze: [1, 0.36, 0.12], more: [1, 1.1] }, wreck: { n: 5, a: [0.5, 0.55, 0.62], b: [0.95, 0.66, 0.25], haze: [0.45, 0.55, 0.7], more: [0.75, 0.5] }, dust: { n: 0, a: [0.8, 0.62, 0.66], b: [0.95, 0.8, 0.6], haze: [0.95, 0.6, 0.55], more: [0.12, 3.2] },
};
export const COMET_LOOK = {
  ice: { n: 1, a: [0.7, 0.88, 1], b: [1, 1, 1], gas: [0.35, 0.68, 1], dust: [0.95, 0.9, 0.78], tail: [1, 0.8] }, ember: { n: 4, a: [0.32, 0.2, 0.16], b: [1, 0.45, 0.12], gas: [1, 0.3, 0.12], dust: [1, 0.72, 0.25], tail: [0.7, 1] }, venom: { n: 1, a: [0.5, 0.8, 0.6], b: [0.8, 1, 0.8], gas: [0.25, 1, 0.55], dust: [0.75, 1, 0.65], tail: [1.1, 0.5] },
  twin: { n: 1, a: [0.72, 0.8, 0.9], b: [1, 1, 1], gas: [0.5, 0.6, 1], dust: [1, 0.85, 0.75], tail: [0.8, 1] }, stone: { n: 0, a: [0.6, 0.52, 0.42], b: [0.86, 0.68, 0.42], gas: [0.6, 0.55, 0.45], dust: [0.75, 0.62, 0.45], tail: [0, 0.22] }, iron: { n: 2, a: [0.42, 0.45, 0.52], b: [0.75, 0.5, 0.38], gas: [0.5, 0.5, 0.55], dust: [0.6, 0.5, 0.45], tail: [0, 0.12] },
  crystal: { n: 3, a: [0.72, 0.45, 1], b: [0.4, 0.9, 1], gas: [0.62, 0.4, 1], dust: [0.5, 0.85, 1], tail: [0.25, 0.3] },
};
// What a system of the galaxy has its belts and its comet made of (Phex: "populate the galaxy with the new belts"; which goes where is a choice). Looks only: no
// rule knows of it, a rock is where and as large as it was. The system's seed, star, place and zone say it, so it is the same for everyone and on every visit:
// these numbers are never changed (tests/test-lms-belts.html holds them fast). belts: how far out each is, as a share of the room; the first is the main one.
// How likely each is: ice where it is cold, ember where it is hot, crystal only where there is crystal to mine, wrecks where there is fighting
const HEAT = { yellow: 1, red: 0.45, blue: 2.6, twin: 1.7, pulsar: 1.2, hole: 1.4 }, WRECKS = { rim: 0.1, outer: 0.4, inner: 1, wild: 1, core: 1.8 }, RICH = ['inner', 'wild', 'core'];
export function madeFor(s, belts) {
  const n = (s.seed >>> 0) % 7919, heat = HEAT[s.star] ?? 1, L = s.layout, sp = s.special, rich = RICH.includes(s.zone) || sp === 'ruin', strange = s.star === 'pulsar' || s.star === 'hole';
  const pick = (w, k) => { const l = Object.entries(w).filter(([, v]) => v > 0); let x = H(n + 0.5 + k * 17.3) * l.reduce((sum, [, v]) => sum + v, 0); for (const [id, v] of l) if ((x -= v) < 0) return id; return l.at(-1)[0]; };
  const kinds = []; belts.forEach((orb, i) => {
    const warm = heat * (0.55 / orb) * (0.55 / orb); if (!i && sp === 'graveyard') return kinds.push('wreck'); if (!i && L === 'frozen') return kinds.push('ice'); if (!i && L === 'molten') return kinds.push('ember');
    const w = { stone: 1.6, iron: 1.5, ice: Math.max(0, 1.1 - warm) * 6, ember: Math.max(0, warm - 1.1) * 3, crystal: rich ? (strange ? 3 : 1.5) : 0, wreck: WRECKS[s.zone] ?? 0.3, dust: i ? 0 : L === 'nebula' ? 5 : 0.9 };   // dust only as the main one: a loose ring's rocks are few
    if (i) w[kinds[i - 1]] = 0; kinds.push(pick(w, i));   // two beside each other are never the same
  });
  // a comet storm and a team's home (where the guide speaks of the comet's tail) have a comet; elsewhere it can be an asteroid
  const tails = { ice: 2.6, ember: Math.max(0, heat - 0.9) * 2, venom: strange ? 2.5 : 0.9, twin: 1 }, bare = { stone: 1, iron: sp === 'graveyard' ? 3 : 1, crystal: rich ? 1.2 : 0 };
  const comet = L === 'molten' ? 'ember' : pick(L === 'frozen' ? { ice: 1, twin: 1 } : sp === 'comets' || s.home != null ? tails : { ...tails, ...bare }, 9);
  return Object.freeze({ belts: Object.freeze(kinds), comet });
}
// what each looks like in a system as built (system.js); the plain world without a galaxy keeps its stone and ice. b: which belt
export const beltLook = (sys, b = 0) => BELT_LOOK[sys.plan?.made?.belts[b]] ?? BELT_LOOK.stone;
export const cometLook = (sys) => COMET_LOOK[sys.plan?.made?.comet] ?? COMET_LOOK.ice;
// a rock of the rules (sys.rocks): the main belt's turn with it, the loose ones lie round their ring, those near the edge are stone
export function rockLook(sys, r) {
  if (r.belt) return beltLook(sys); const l = sys.plan?.belts; if (!l || l.length < 2) return BELT_LOOK.stone;
  const d = Math.sqrt(r.x * r.x + r.y * r.y) / sys.R; for (let i = 1; i < l.length; i++) if (Math.abs(d - l[i] * 0.92) < 0.012) return beltLook(sys, i); return BELT_LOOK.stone;
}
// what each look of a planet is in the picture, and its colour; the colours of the stars
export const WORLD = { mint: ['earth', [0.16, 0.42, 0.24]], sky: ['ice', [0.42, 0.68, 0.86]], coral: ['lava', [0.76, 0.37, 0.22]], amber: ['rust', [0.85, 0.64, 0.38]], peri: ['giant', [0.32, 0.4, 0.86]], lilac: ['giant', [0.66, 0.5, 0.82]], rose: ['rust', [0.7, 0.42, 0.42]], ink: ['rock', [0.6, 0.62, 0.66]] };
export const SUNS = { yellow: [1, 0.8, 0.5], red: [1, 0.42, 0.22], blue: [0.58, 0.75, 1], twin: [1, 0.84, 0.6], pulsar: [0.78, 0.84, 1], hole: [1, 0.62, 0.32] };
export const starKind = (kind) => (kind === 'pulsar' || kind === 'hole' ? KINDS[kind] : KINDS.sun);
// the number a world's surface comes from. n: the planet's place from the star, 1 the nearest; r, d: its size and a moon's distance in the game's units at REF_R
export const planetSeed = (n, r) => 1 + H((48 + n) * 3.1 + Math.round(r)) * 3, moonSeed = (d) => 0.5 + H(Math.round(d));
export const HOLE_SIZE = 0.7;   // a hole is drawn smaller than its place, to leave room for its disc

// ---- the space behind a system (src/engine/space.js). A sky: { kind, seed, ... }: which of SKIES, which clouds, and of SKY_FORM what is not
// usual: hue and hue2, its two colours as shares of the colour wheel (none: its star's)
export const SKIES = Object.freeze({ plain: 'Only stars', ...Object.fromEntries(Object.entries(SPACES).map(([id, s]) => [id, s.name])) });
// how a sky can be shaped: [least, most, usual]. much: how strong; size: of its clouds; full: how much of it is clouds; dark: dust before
// them; swirl: how twisted; turn: which way it lies; grain; stars: how bright; dots: built out of dots (Dot clouds are)
export const SKY_FORM = Object.freeze({ much: [0.1, 2, 1], size: [0.4, 2.5, 1], full: [0, 2, 1], dark: [0, 2, 1], swirl: [0, 2.5, 1], turn: [0, 1, 0], grain: [0, 2.5, 1], stars: [0, 2, 1], dots: [0, 1, 0] });
export const SKY_SEEDS = Object.freeze([1, 999]);
const SKY_HUE = { yellow: 0.075, red: 0.005, blue: 0.6, twin: 0.045, pulsar: 0.71, hole: 0.03 }, AGAINST = { yellow: 0.565, red: 0.745, blue: 0.72, twin: 0.92, pulsar: 0.515, hole: 0.77 };   // each star's own colour, and the second beside it
const STRONG = { plain: 0, dust: 0.6, nebula: 0.5, river: 0.6, veil: 0.5, dots: 0.5, pillars: 0.4, curtains: 0.55, shells: 0.75, cluster: 0.7, deep: 0.8 };   // how strong each is at 1: it stays behind what matters
const wheel = (h, s, v) => [5, 3, 1].map((n) => { const k = (n + h * 6) % 6; return v - v * s * Math.max(0, Math.min(k, 4 - k, 1)); }), on = (v) => v - Math.floor(v);
// What a system of the galaxy has (choice). Its seed says it, so it is the same for everyone and on every visit (Phex: "a system obviously keeps
// its assigned one"). MIX is therefore never changed: a kind made later comes to a system by OWN_SKIES. A nebula where the system's plan is one
const MIX = Object.freeze(['dust', 'nebula', 'river', 'pillars', 'curtains', 'dust', 'dots', 'cluster', 'nebula', 'deep', 'shells', 'veil']), BURST = Object.freeze(['veil', 'shells']);
export function skyFor(seed, star, layout) {
  const n = seed >>> 0; if (Object.hasOwn(OWN_SKIES, n)) return OWN_SKIES[n]; const pick = (l) => l[Math.floor(H(n % 7919 + 0.5) * l.length)];
  return { kind: layout === 'nebula' ? 'nebula' : star === 'pulsar' || star === 'hole' ? pick(BURST) : pick(MIX), seed: 1 + n % 997 };
}
const usual = (k, kind) => (k === 'dots' ? +(kind === 'dots') : SKY_FORM[k][2]);
// one made safe, only with what differs from the usual; null when it is none
export function tidySky(x) {
  if (!x || typeof x !== 'object' || !Object.hasOwn(SKIES, x.kind)) return null; const no = (v) => Math.round(v * 1e6) / 1e6, o = { kind: x.kind, seed: Math.round(Math.max(SKY_SEEDS[0], Math.min(SKY_SEEDS[1], Number.isFinite(x.seed) ? x.seed : 1))) };
  for (const k of ['hue', 'hue2']) if (Number.isFinite(x[k])) o[k] = no(on(x[k]));
  for (const [k, [lo, hi]] of Object.entries(SKY_FORM)) if (Number.isFinite(x[k])) { const v = no(Math.max(lo, Math.min(hi, x[k]))); if (v !== usual(k, x.kind)) o[k] = v; }
  return o;
}
// every value of it, for a dial; own, own2: its star's colours
export const skyForm = (sky, star) => { const own = SKY_HUE[star] ?? SKY_HUE.yellow, own2 = AGAINST[star] ?? AGAINST.yellow; return { ...Object.fromEntries(Object.keys(SKY_FORM).map((k) => [k, usual(k, sky.kind)])), ...sky, hue: sky.hue ?? own, hue2: sky.hue2 ?? own2, own, own2 }; };
// what a painter wants of it: { kind, seed, a, b, form, size, turn } for its picture, { much, stars, dots } for a frame. Two systems with one kind of star are not quite the same colour
export function skyLook(sky, star) {
  if (!sky || !Object.hasOwn(SKIES, sky.kind)) return null; const f = skyForm(sky, star), h = sky.hue ?? f.hue + (H(sky.seed * 1.7) - 0.5) * 0.05, k = sky.hue2 ?? f.hue2 + (H(sky.seed * 2.9) - 0.5) * 0.08;
  return { kind: sky.kind === 'plain' ? 'dust' : sky.kind, seed: sky.seed, a: wheel(on(h), 0.76, 1), b: wheel(on(k), 0.72, 0.78), form: [f.full, f.dark, f.swirl, f.grain], size: f.size, turn: f.turn, much: STRONG[sky.kind] * f.much, stars: f.stars, dots: f.dots };
}
