// What the bodies of a star system look like, for the game's map (stars.js, world-gl.js) and the System designer (system-space.js),
// so both show the same worlds. The drawing itself: src/engine/worlds.js. No DOM, no three.js.
import { KINDS } from '../../src/engine/worlds.js';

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
// what each look of a planet is in the picture, and its colour; the colours of the stars
export const WORLD = { mint: ['earth', [0.16, 0.42, 0.24]], sky: ['ice', [0.42, 0.68, 0.86]], coral: ['lava', [0.76, 0.37, 0.22]], amber: ['rust', [0.85, 0.64, 0.38]], peri: ['giant', [0.32, 0.4, 0.86]], lilac: ['giant', [0.66, 0.5, 0.82]], rose: ['rust', [0.7, 0.42, 0.42]], ink: ['rock', [0.6, 0.62, 0.66]] };
export const SUNS = { yellow: [1, 0.8, 0.5], red: [1, 0.42, 0.22], blue: [0.58, 0.75, 1], twin: [1, 0.84, 0.6], pulsar: [0.78, 0.84, 1], hole: [1, 0.62, 0.32] };
export const starKind = (kind) => (kind === 'pulsar' || kind === 'hole' ? KINDS[kind] : KINDS.sun);
const H = (s) => { const x = Math.sin(s * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
// the number a world's surface comes from. n: the planet's place from the star, 1 the nearest; r, d: its size and a moon's distance in the game's units at REF_R
export const planetSeed = (n, r) => 1 + H((48 + n) * 3.1 + Math.round(r)) * 3, moonSeed = (d) => 0.5 + H(Math.round(d));
export const HOLE_SIZE = 0.7;   // a hole is drawn smaller than its place, to leave room for its disc
