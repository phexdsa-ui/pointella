// The trailer's cut of the intro (docs/intro.md): the same sets and people as the chapters, told as a trailer. Every cut lies on a beat of
// 90 a minute; the shots get shorter and shorter until it goes black. The station itself tells
// what the pictures cannot: its display in the corner, and the alarm (Phex: "give it some breach alert"); two lines are spoken.
//   SHOTS      in order: { beats, set, id, at, rate, cam, card, lines, black, title, open, close, filter }
//     set, id  the chapter it is taken from (hall.js, space.js), from its second `at`, `rate` times as fast; at may be a function of
//              the blows in the fight: (hits, last) => second, so that a blow lands on a beat
//     cam      (k, v, P) => { eye, look, fov, focus, film }: another camera; k runs from 0 to 1 over the shot, v is the chapter's own
//     status   what the station's own small display says (../signs.js)   alert  [words, second it goes off]: across the picture   screen  the display fills the picture
//     lines    [second into the shot, who, what]      open, close  seconds it takes to come out of the dark, to go into it      title  [name, line under it]
//   trailer(intro)  -> { shots (with .from, .secs), secs, show(t, faces) -> { shot, at }
import { mix, ease } from './kit.js';

export const BEAT = 2 / 3;
const by = (P, id, dx, dy, dz, fov, up = 0) => { const h = P.spot(id, 'Head'); return { eye: [h[0] + dx, h[1] + dy, h[2] + dz], look: [h[0], h[1] - 0.25 + up, h[2]], fov, focus: Math.hypot(dx, dy, dz) + 1.4 }; }; // close to a face
const SEEN = [[4, 9], [9, 12.6], [12.6, 21]]; // when the fight's own camera looks at duel n (hall.js)
const hit = (n, i, before = 1) => (F) => Math.max(SEEN[n][0], F.hits.filter((h) => h.n === n && h.kind !== 'land' && h.t > SEEN[n][0] && h.t < SEEN[n][1])[i].t - before * BEAT); // the i-th blow of duel n that is seen, `before` beats ahead of it
const H = (id, at, rate = 1) => ({ set: 'hall', id, at, rate }), X = (id, at, rate = 1) => ({ set: 'space', id, at, rate });
const STATION = (k, v) => ({ film: { ...v.film, light: 0.5, dark: 0.75 }, eye: [mix(-26, -14, k), mix(15, 11, k), mix(92, 78, k)], look: [-4, -1, 0], fov: 32 });

const QUIET = { say: 'All quiet', tone: 'MINT', core: 1 }, NOISE = { say: 'Noise at section 7', tone: 'AMBER', noise: true }, BREACH = { say: 'Hull breach, section 7', tone: 'RED', spread: 3, way: 0 }, INSIDE = { say: 'Intruders: 4', tone: 'RED', spread: 6, way: 0.3 }, DEEPER = { ...INSIDE, spread: 9, way: 0.6 }, LOST = { say: 'Core lost', tone: 'RED', spread: 12, core: 0, power: 0.6 }, RESERVE = { say: 'Running on reserve', tone: 'AMBER', spread: 5, core: 0, power: 0.7 };
export const SHOTS = [
  { beats: 10, ...X('quiet', 0.6, 0.75), open: 1.8, cam: STATION, status: QUIET },
  { beats: 8, ...H('watch', 0), status: QUIET },
  { beats: 4, ...H('knock', 0.75, 0.9), status: NOISE, cam: (k) => ({ eye: [mix(-8, -7, k), 2.6, mix(-33, -36, k)], look: [2, 8, -58], fov: 40, focus: 40 }) },
  { beats: 4, ...H('knock', 3.25), alert: ['Breach alert', 0.72], cam: (k, v) => ({ eye: [2.5 + (v.eye[0] % 0.2), 1.3 + Math.max(0, v.film.light - 0.85), -27], look: [0, 7.4, -58], fov: 47 }) },
  { beats: 4, screen: 'Breach alert', status: { spread: 8, way: 0, grow: true } },
  { beats: 4, ...H('run', 0.2), status: BREACH },
  { beats: 8, ...H('knock', 5.2), status: BREACH, lines: [[0.67, 'echo', 'Knock knock.']], cam: (k, v, P) => { const g = P.spot('grimm', 'Hip'); return { eye: [1.2, mix(2.4, 3.2, k), mix(-3, -7, k)], look: [0, 6.6, g[2]], fov: mix(24, 27, k), focus: Math.abs(g[2]) + 4 }; } },
  { beats: 2, ...H('knock', 9.4), status: INSIDE, cam: (k, v, P) => { const g = P.spot('grimm', 'Hip'); return { eye: [2.4, 1, g[2] + 9 - k], look: [0.2, 1.9, g[2]], fov: 38, focus: 10 }; } },
  { beats: 2, ...H('run', 1.9), status: INSIDE, cam: (k, v, P) => by(P, 'warrior', -1.6 + 0.6 * k, -0.2, -8, 26) },
  { beats: 2, ...H('grimm', 1), status: INSIDE, cam: (k, v, P) => by(P, 'viktor', 2.1 - 0.4 * k, -0.1, 5.4, 24) },
  { beats: 2, ...H('grimm', 2), status: INSIDE, cam: (k, v, P) => by(P, 'echo', -2.2 + 0.4 * k, -0.1, 5.2, 24) },
  { beats: 8, ...H('grimm', 0.6), status: INSIDE, lines: [[0.67, 'grimm', 'Nothing personal. We just want your core.']] },
  { beats: 4, ...H('fight', 0.9), status: INSIDE },
  { beats: 2, ...H('fight', hit(0, 2)), status: INSIDE },
  { beats: 2, ...H('fight', hit(1, 3)), status: INSIDE },
  { beats: 2, ...X('chase', 5.4) },
  { beats: 2, ...H('fight', hit(2, 1)), status: DEEPER },
  { beats: 2, screen: 'Core unguarded', status: { spread: 9, way: 0.72, on: 0.25 } },
  { beats: 1, ...H('fight', hit(0, 3, 0.5)), status: DEEPER },
  { beats: 1, ...H('fight', hit(1, 1, 0.5)), status: DEEPER },
  { beats: 1, ...X('chase', 1.2), cam: (k) => ({ eye: [mix(-8, 4, k), 3, 30], look: [2, 2, -40], fov: 50 }) },
  { beats: 1, ...H('grimm', 1.5), status: DEEPER, cam: (k, v, P) => by(P, 'grimm', 0.9, 0.3, 5.6, 17, 0.6) },
  { beats: 1, ...X('chase', 12.25) },
  { beats: 1, ...H('fight', hit(0, 0, 0.5)), status: DEEPER },
  { beats: 5, ...H('fight', (F) => F.last - 1.4 * BEAT), status: DEEPER },
  { beats: 4, ...H('core', 0.8), status: LOST },
  { beats: 6, ...H('core', 3.75), status: LOST },
  { beats: 13, ...H('raid', 0), status: RESERVE },
  { beats: 11, ...H('raid', 8.67, 0.8), title: ['Nothing personal', 'Chapter one'], close: 1.4, cam: (k, v) => ({ eye: [mix(-2.4, -1.4, k), mix(5.8, 6.4, k), mix(5, 2, k)], look: [0.6, 7.6, -40] }) },
];

export function trailer(intro, SHOTS_ = null, facts = null) {
  if (SHOTS_) return cutOf(intro, SHOTS_, facts); // another film with its own list
  intro.view({ set: 'hall', id: 'fight' }, 0); const told = intro.sets.hall.chapters.fight, F = { hits: told.hits, last: told.told.back(told.told[2].last) };
  return cutOf(intro, SHOTS, F);
}
function cutOf(intro, list, F) {
  let from = 0; const shots = list.map((s) => { const secs = s.beats * BEAT, one = { ...s, from, secs, at: typeof s.at === 'function' ? s.at(F) : s.at }; from += secs; return one; });
  return { shots, secs: from, hits: F.hits ?? [],
    show(t, faces) {
      t = Math.max(0, Math.min(from - 1e-4, t)); const s = shots.findLast((x) => t >= x.from), at = t - s.from; if (!s.black && !s.screen) { if (intro.sets.hall) intro.sets.hall.clock = t; intro.view(s, s.at + at * s.rate, faces, s.cam ? (v, P) => s.cam(ease(at / s.secs) * 0.5 + at / s.secs * 0.5, v, P) : null); }
      return { shot: s, at };
    } };
}
