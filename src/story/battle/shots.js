// "Last man standing": the ship battle's shot list (docs/battle-film.md), in beats of 90 a minute; the fields are those of ../intro/trailer.js.
// We stay with one small ship. No cards: two numbers count the ships of both sides, ours blue, theirs red. 301 at first, 1 at the end: the game's name, told as a story.
//     count [ours, theirs, ours at the end, theirs at the end]   big: the numbers are what the shot is about
import { mix } from '../intro/kit.js';
const S = (id, at, rate = 1) => ({ set: 'battle', id, at, rate });
const near = (A, dx, dy, dz, lx, ly, lz) => { const p = A.hero.at; return { eye: [p[0] + dx, p[1] + dy, p[2] + dz], look: [p[0] + lx, p[1] + ly, p[2] + lz] }; };
const A0 = [301, null, 301, null];
export const SHOTS = [
  { beats: 10, ...S('fleet', 0), open: 1.8, count: A0, cam: (k) => ({ eye: [mix(-5, -46, k * k), mix(0.8, 9, k), mix(5.5, 30, k * k)], look: [mix(0, 24, k), mix(0.2, 2, k), mix(0, -14, k)], fov: mix(30, 40, k) }) },
  { beats: 5, ...S('fleet', 9), count: A0, cam: (k) => ({ eye: [mix(24, 14, k), mix(-10, -4, k), mix(52, 58, k)], look: [-86, 4, -50], fov: 44, focus: 900 }) },
  { beats: 3, ...S('fleet', 14), count: A0, cam: (k) => ({ eye: [mix(4.6, 4, k), 0.7, 4.4], look: [0, 0.1, 0], fov: 27, focus: 7 }) },
  { beats: 7, ...S('arrive', 0), count: [301, 0, 301, 423], alert: ['Enemy fleet', 2.67] },
  { beats: 5, ...S('line', 0), count: [301, 423, 301, 423], cam: (k) => ({ eye: [0, 7, mix(168, 150, k)] }) },
  { beats: 2, ...S('clash', 0.4), count: [301, 423, 268, 401], cam: (k) => ({ eye: [mix(-6, 2, k), -6, 52], look: [2, 2, -30], fov: 54 }) },
  { beats: 3, ...S('clash', 1.6), count: [268, 401, 221, 377] },
  { beats: 2, ...S('clash', 4), count: [221, 377, 190, 362], cam: (k) => ({ eye: [mix(18, 10, k), 12, 14], look: [-10, 0, -60], fov: 42 }) },
  { beats: 2, ...S('clash', 5.2), count: [190, 362, 158, 341], cam: (k, v, A) => ({ ...near(A, 11, 0.8, 3.5, -4, 0.5, -1), fov: 40 }) },
  { beats: 1, ...S('clash', 6.6), count: [158, 341, 141, 330], cam: () => ({ eye: [-40, -14, 6], look: [20, 6, -60], fov: 40 }) },
  { beats: 1, ...S('clash', 3.1), count: [141, 330, 122, 318], cam: () => ({ eye: [30, 16, 10], look: [-20, -6, -50], fov: 38 }) },
  { beats: 1, ...S('clash', 7.4), count: [122, 318, 104, 306], cam: (k, v, A) => ({ ...near(A, -3, 5, 6, 3, 0, -2), fov: 44 }) },
  { beats: 1, ...S('clash', 8.7), count: [104, 306, 86, 295], cam: () => ({ eye: [-10, 20, 0], look: [-30, 2, -76], fov: 48 }) },
  { beats: 0.5, ...S('clash', 2.4), count: [86, 295, 76, 290], cam: () => ({ eye: [6, 3, 8], look: [30, 4, -40], fov: 30 }) },
  { beats: 0.5, ...S('clash', 9.2), count: [76, 290, 65, 284], cam: () => ({ eye: [-60, 0, -8], look: [-10, 6, -76], fov: 34 }) },
  { beats: 0.5, ...S('clash', 5.9), count: [65, 284, 57, 278], cam: (k, v, A) => ({ ...near(A, 5, 0.4, 2.4, 0, 0, 0), fov: 30 }) },
  { beats: 0.5, ...S('clash', 7.9), count: [57, 278, 46, 271], cam: () => ({ eye: [50, -10, 0], look: [0, 6, -50], fov: 34 }) },
  { beats: 0.5, ...S('clash', 4.7), count: [46, 271, 37, 266], cam: () => ({ eye: [-20, -18, 10], look: [10, 10, -50], fov: 32 }) },
  { beats: 0.5, ...S('clash', 9.9), count: [37, 266, 29, 260], cam: () => ({ eye: [-30, 8, -8], look: [-24, 4, -84], fov: 40 }) },
  { beats: 6, ...S('clash', (F) => F.BIG - 0.5, 0.55), count: [29, 260, 2, 231], cam: (k, v, A) => { const p = A.hero.at; return { eye: [p[0] + 16, p[1] + 1.5, p[2] + 11], look: [p[0] - 14, p[1] + 1, p[2] - 14], fov: 44, focus: 900 }; } },
  { beats: 15, ...S('after', 0), open: 1.2, count: [1, 217, 1, 217], big: true },
  { beats: 1, black: true },
  { beats: 9, black: true, logo: true },
];
