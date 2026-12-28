// The trailer's cut of the intro (docs/intro.md): the same sets and people as the chapters, told as a trailer. Every cut lies on a beat of
// 90 a minute; the shots get shorter and shorter until it goes black. Cards tell what the pictures cannot; two lines are spoken.
//   SHOTS      in order: { beats, set, id, at, rate, cam, card, lines, black, title, open, close, filter }
//     set, id  the chapter it is taken from (hall.js, space.js), from its second `at`, `rate` times as fast; at may be a function of
//              the blows in the fight: (hits, last) => second, so that a blow lands on a beat
//     cam      (k, v, P) => { eye, look, fov, focus, film }: another camera; k runs from 0 to 1 over the shot, v is the chapter's own
//     card     words over the picture, which goes dark and soft behind them      lines  [second into the shot, who, what]
//     black    nothing at all      open, close  seconds it takes to come out of the dark, to go into it      filter  the page's own (CSS) on the picture
//   trailer(intro)  -> { shots (with .from, .secs), secs, show(t, faces) -> { shot, at }
import { mix, ease } from './kit.js';

export const BEAT = 2 / 3;
const by = (P, id, dx, dy, dz, fov, up = 0) => { const h = P.spot(id, 'Head'); return { eye: [h[0] + dx, h[1] + dy, h[2] + dz], look: [h[0], h[1] - 0.25 + up, h[2]], fov, focus: Math.hypot(dx, dy, dz) + 1.4 }; }; // close to a face
const SEEN = [[4, 9], [9, 12.6], [12.6, 21]]; // when the fight's own camera looks at duel n (hall.js)
const hit = (n, i, before = 1) => (F) => Math.max(SEEN[n][0], F.hits.filter((h) => h.n === n && h.kind !== 'land' && h.t > SEEN[n][0] && h.t < SEEN[n][1])[i].t - before * BEAT); // the i-th blow of duel n that is seen, `before` beats ahead of it
const H = (id, at, rate = 1) => ({ set: 'hall', id, at, rate }), X = (id, at, rate = 1) => ({ set: 'space', id, at, rate });
const STATION = (k, v) => ({ film: { ...v.film, light: 0.5, dark: 0.75 }, eye: [mix(-26, -14, k), mix(15, 11, k), mix(92, 78, k)], look: [-4, -1, 0], fov: 32 });

export const SHOTS = [
  { beats: 3, black: true },
  { beats: 10, ...X('quiet', 0.6, 0.75), open: 2.6, cam: STATION },
  { beats: 4, ...X('quiet', 5.6, 0.2), card: 'The lights were on', cam: (k, v) => STATION(1, v) },
  { beats: 8, ...H('watch', 0), open: 0.7 },
  { beats: 4, ...H('knock', 0.75, 0.9), cam: (k) => ({ eye: [mix(-8, -7, k), 2.6, mix(-33, -36, k)], look: [2, 8, -58], fov: 40, focus: 40 }) },
  { beats: 4, ...H('knock', 3.15, 0.05), card: 'The door was shut', cam: () => ({ eye: [-7, 2.6, -36], look: [2, 8, -58], fov: 40 }) },
  { beats: 4, ...H('knock', 3.25), cam: (k, v) => ({ eye: [2.5 + (v.eye[0] % 0.2), 1.3 + Math.max(0, v.film.light - 0.85), -27], look: [0, 7.4, -58], fov: 47 }) },
  { beats: 9, ...H('knock', 5.2), lines: [[0.67, 'echo', 'Knock knock.']], cam: (k, v, P) => { const g = P.spot('grimm', 'Hip'); return { eye: [1.2, mix(2.4, 3.2, k), mix(-3, -7, k)], look: [0, 6.6, g[2]], fov: mix(24, 27, k), focus: Math.abs(g[2]) + 4 }; } },
  { beats: 4, ...H('knock', 10.5, 0.05), card: 'They came anyway' },
  { beats: 2, ...H('knock', 9.4), cam: (k, v, P) => { const g = P.spot('grimm', 'Hip'); return { eye: [2.4, 1, g[2] + 9 - k], look: [0.2, 1.9, g[2]], fov: 38, focus: 10 }; } },
  { beats: 2, ...H('grimm', 1), cam: (k, v, P) => by(P, 'viktor', 2.1 - 0.4 * k, -0.1, 5.4, 24) },
  { beats: 2, ...H('grimm', 2), cam: (k, v, P) => by(P, 'echo', -2.2 + 0.4 * k, -0.1, 5.2, 24) },
  { beats: 8, ...H('grimm', 0.6), lines: [[0.67, 'grimm', 'Nothing personal. We just want your core.']] },
  { beats: 4, ...H('fight', 0.9) },
  { beats: 2, ...H('fight', hit(0, 2)) },
  { beats: 2, ...H('fight', hit(1, 3)) },
  { beats: 2, ...H('fight', hit(2, 1)) },
  { beats: 2, ...X('chase', 5.4) },
  { beats: 1, ...H('fight', hit(0, 3, 0.5)) },
  { beats: 1, ...H('fight', hit(1, 1, 0.5)) },
  { beats: 1, ...X('chase', 1.2), cam: (k) => ({ eye: [mix(-8, 4, k), 3, 30], look: [2, 2, -40], fov: 50 }) },
  { beats: 1, ...H('core', 1.6) },
  { beats: 0.5, ...H('grimm', 1.5), cam: (k, v, P) => by(P, 'grimm', 0.5, 0.7, 5, 15, 0.85) },
  { beats: 0.5, ...H('fight', hit(0, 0, 0.2)) },
  { beats: 0.5, ...H('knock', 2.2), cam: () => ({ eye: [-7, 5, -42], look: [-4, 9, -58], fov: 34 }) },
  { beats: 0.5, ...X('chase', 12.25) },
  { beats: 0.5, ...H('grimm', 1), cam: (k, v, P) => by(P, 'viktor', 1.6, 0.6, 3.8, 20, 0.75) },
  { beats: 0.5, ...H('fight', hit(1, 0, 0.2)) },
  { beats: 5, ...H('fight', (F) => F.last - 1.4 * BEAT) },
  { beats: 4, black: true },
  { beats: 10, ...H('after', 0), filter: 'saturate(.22) brightness(1.2)', open: 1.6, close: 0.5 },
  { beats: 2, black: true },
  { beats: 14, ...H('heart', 0), title: true, close: 1.6 },
];

export function trailer(intro) {
  intro.view({ set: 'hall', id: 'fight' }, 0); const told = intro.sets.hall.chapters.fight, F = { hits: told.hits, last: told.told.back(told.told[2].last) }; let from = 0;
  const shots = SHOTS.map((s) => { const secs = s.beats * BEAT, one = { ...s, from, secs, at: typeof s.at === 'function' ? s.at(F) : s.at }; from += secs; return one; });
  return { shots, secs: from, hits: F.hits,
    show(t, faces) {
      t = Math.max(0, Math.min(from - 1e-4, t)); const s = shots.findLast((x) => t >= x.from), at = t - s.from; if (!s.black) intro.view(s, s.at + at * s.rate, faces, s.cam ? (v, P) => s.cam(ease(at / s.secs) * 0.5 + at / s.secs * 0.5, v, P) : null);
      return { shot: s, at };
    } };
}
