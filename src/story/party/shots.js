// The New Year film's shot list (docs/new-year-film.md): the crew lands on the fun planet minutes before midnight. Everybody dances; Ivan has promised his dance for midnight.
// Beats of 120 a minute (half a second each), so that cuts and steps fall on the music. A shot is as in ../shots.js; its scene is one of party.js's chapters.
// `mark` names a moment the scenes and the fireworks need to know: drop (the music sets in), count (ten to go), midnight, solo (Ivan), all (everybody the same steps), wink, away, play (a player takes over).
import { FUTURE_ASKS, IVAN_SAYS } from '../film-lines.js';
export const NY_BEAT = 0.5;
const S = (id, at = 0, rate = 1) => ({ set: 'party', id, at, rate }), mix = (a, b, k) => a + (b - a) * k;
const at = (P, id, dx, dy, dz, fov, { up = 0, bone = 'Head', side = 0 } = {}) => { const h = P.spot(id, bone), far = P.light && !['warrior', 'future'].includes(id) ? 2.4 : 1; /* their small models have no face for a close-up */ return { eye: [h[0] + dx * far, h[1] + dy * far, h[2] + dz * far], look: [h[0] + side, h[1] + up - (far - 1) * 1.1, h[2]], fov, focus: Math.hypot(dx, dy, dz) * far + 3 }; };

export const NEWYEAR = [
  // quiet: a small ship, a planet that shines
  { beats: 14, ...S('space'), open: 2.4 },
  { beats: 8, ...S('land') },
  { beats: 8, ...S('ramp', 0) },
  { beats: 6, ...S('ramp', 4.6), cam: (k, v, P) => ({ eye: [mix(-17, -13, k), 53, mix(253, 249, k)], look: [mix(0, 1, k), 54.5, 275], fov: 36, focus: 26 }) },
  { beats: 4, ...S('awe', 0), cam: (k, v, P) => at(P, 'femme-fatale', mix(-1.4, -0.8, k), -0.5, mix(-6.4, -5.6, k), 27, { up: -0.1 }) },
  { beats: 2, ...S('awe', 2), cam: (k, v, P) => at(P, 'mechanic', mix(1.6, 1.3, k), -0.4, -5.6, 27, { up: -0.1 }) },
  { beats: 2, ...S('awe', 3), cam: (k, v, P) => at(P, 'warrior', mix(0.8, 0.5, k), -0.3, -6.2, 27, { up: -0.1 }) },
  // there it is
  { beats: 14, mark: 'drop', ...S('reveal') },
  { beats: 4, ...S('party', 0), cam: (k) => ({ eye: [mix(-26, -8, k), mix(15, 12, k), mix(78, 70, k)], look: [mix(-4, 2, k), 13, -60], fov: 50, focus: 60 }) },
  { beats: 4, ...S('party', 2), cam: (k, v, P) => ({ eye: [mix(15, 9, k), 4.4, mix(38, 36, k)], look: [-1, 6.2, 12], fov: 40, focus: 30, gap: [6, 26, 17] }) },
  { beats: 4, ...S('party', 4), cam: (k, v, P) => ({ eye: [mix(-10, 9, k), mix(19, 21, k), SZ + 30], look: [0, 20.5, SZ], fov: 36, focus: 32 }) },
  { beats: 4, ...S('party', 6), cam: (k, v, P) => ({ eye: [mix(24, 28, k), mix(3, 5, k), mix(31, 27, k)], look: [33, 5.8, 8], fov: 38, focus: 24, gap: [32, 14, 13] }) },
  { beats: 4, ...S('party', 8), cam: (k, v, P) => ({ eye: [mix(-34, -40, k), 5, 26], look: [-39, 6.4, 0], fov: 42, focus: 29, gap: [-39, 6, 19] }) },
  { beats: 4, ...S('ride', 0) },
  { beats: 4, ...S('party', 10), cam: (k, v, P) => ({ eye: [mix(52, 45, k), 5.5, mix(54, 56, k)], look: [47, 5.6, 30], fov: 36, focus: 27, gap: [50, 38, 16] }) },
  { beats: 8, ...S('ask', 0), lines: [[1.1, 'future', FUTURE_ASKS[0]]] },
  { beats: 8, ...S('ask', 4), cam: (k, v, P) => at(P, 'warrior', mix(-3.6, -3, k), -0.3, mix(-8.4, -7.6, k), 30, { up: -0.5 }), lines: [[0.3, 'warrior', IVAN_SAYS[0]]] },
  { beats: 6, ...S('grump', 0) },
  // ten to go
  { beats: 6, mark: 'count', ...S('queen', 0) },
  { beats: 4, ...S('count', 3), cam: (k, v, P) => ({ eye: [mix(-3, -1, k), 8, 6], look: [-3, 9, 30], fov: 40, focus: 30 }) },
  { beats: 4, ...S('count', 5), cam: (k, v, P) => at(P, 'warrior', mix(2.6, 1.8, k), -0.6, mix(-13, -11, k), 34, { up: -1.4 }) },
  { beats: 6, ...S('count', 7), cam: (k) => ({ eye: [mix(-12, -10, k), 5, mix(66, 60, k)], look: [0, mix(46, 57, k), -120], fov: 61, focus: 400 }) },
  // midnight
  { beats: 10, mark: 'midnight', ...S('sky', 0) },
  { beats: 4, ...S('cheer', 0), cam: (k, v, P) => ({ eye: [mix(-6, 3, k), 6.5, mix(4, 7, k)], look: [-1, 9.4, 30], fov: 42, focus: 30 }) },
  { beats: 4, ...S('cheer', 2), cam: (k, v, P) => ({ eye: [mix(22, 14, k), mix(14, 24, k), SZ + 24], look: [0, 16, 20], fov: 52, focus: 60 }) },
  { beats: 8, ...S('whales', 0) },
  { beats: 8, ...S('coax', 0), lines: [[0.4, 'future', FUTURE_ASKS[1]]] },
  { beats: 6, ...S('solo', 0), lines: [[0.7, 'warrior', IVAN_SAYS[1]]], cam: (k, v, P) => ({ ...at(P, 'warrior', mix(1.6, 0.8, k), -0.4, mix(9, 7.4, k), 30, { up: -0.5 }) }) },
  { beats: 6, mark: 'solo', ...S('solo', 3), cam: (k, v, P) => ({ eye: [mix(-24, -8, k), mix(6, 8, k), mix(33, 37, k)], look: [0, 5, 9], fov: 42, focus: 34 }) },
  { beats: 6, ...S('solo', 6), cam: (k, v, P) => ({ eye: [mix(6, -2, k), 4.2, mix(36, 34, k)], look: [mix(5, -6, k), 5, 9], fov: 42, focus: 32 }) },
  { beats: 8, mark: 'all', ...S('all', 0), cam: (k) => ({ eye: [mix(-6, 6, k), mix(7, 9, k), mix(47, 52, k)], look: [0, 8, 0], fov: 46, focus: 70 }) },
  { beats: 4, ...S('all', 4), cam: (k) => ({ eye: [mix(-58, -40, k), 26, mix(62, 70, k)], look: [4, 12, -30], fov: 48, focus: 110 }) },
  { beats: 8, mark: 'wink', ...S('face', 0) },
  { beats: 10, mark: 'away', ...S('away', 0) },
  { beats: 14, ...S('planet', 0), title: ['Happy New Year', '2027'], gold: true, close: 0.4 },
  // and now you
  { beats: 24, mark: 'play', ...S('play', 0), open: 0.4, play: true },
  { beats: 16, black: true, logo: true }, // the logo's own film stands still after 5.3 s
];
export const SZ = -128; // the stage (fest.js PLACES)
export const MARKS = (() => { const m = {}; let t = 0; for (const s of NEWYEAR) { if (s.mark) m[s.mark] = t; t += s.beats * NY_BEAT; } m.end = t; return m; })();
