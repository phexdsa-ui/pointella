// Our films' shot lists (docs/opening-film.md). FILMS: opening (the start of the game), pirates (the first time somebody meets them),
// battle (the first fight against other players). The opening is one long story from the whales to the whales. The enemy fleet at the station is only the
// noise: while everybody looks outside, the pirates come in for the core. At the end one ship is left.
//   Cuts lie on a beat of 90 a minute; calm scenes hold for ten beats and more, the shots get shorter towards the middle, and long again.
//   SHOTS      in order: { beats, set, id, at, rate, cam, status, alert, screen, count, big, lines, black, logo, open, close }
//     set, id  the scene (intro/hall.js, intro/space.js, battle/armada.js, battle/scenes.js), from its second `at`, `rate` times as fast; at may be
//              a function of what the scenes know (F: the blows of the fight, when the mothership goes), so that a blow lands on a beat
//     cam      (k, v, P) => { eye, look, fov, focus, film }: another camera; k runs from 0 to 1 over the shot, v is the scene's own, P its people (or fleet)
//     status   what the station's own small display says (signs.js)   alert  [words, second it goes off]: across the picture   screen  the display fills the picture
//     count    [our ships, theirs, ours at the end, theirs at the end]   big: the numbers are what the shot is about   run  [from, to] seconds: they change only then
//     turn     [yaw, pitch, nearer]: the camera turned a little by hand, as a drag on the film does it (0, 0, 1 is as it was); found in the studio's Films tool
//     lines    [second into the shot, who, what, 'radio': a voice from far away]      open, close  seconds it takes to come out of the dark, to go into it      black  nothing at all      logo  the game's      title  [name, line under it]; gold: in gold over a clear picture
//   cutOf(film, SHOTS, F)  -> { shots (with .from, .secs), secs, show(t, faces, lens) -> { shot, at } }
import { CONCERT, CONCERT_BEAT } from './concert/shots.js';
import { mix, ease } from './intro/maths.js';
import { BOARDERS, COMING, HELP, MORE } from './film-lines.js';

import { NEWYEAR, NY_BEAT } from './party/shots.js';
export const BEAT = 2 / 3;
const by = (P, id, dx, dy, dz, fov, up = 0) => { const h = P.spot(id, 'Head'); return { eye: [h[0] + dx, h[1] + dy, h[2] + dz], look: [h[0], h[1] - 0.25 + up, h[2]], fov, focus: Math.hypot(dx, dy, dz) + 1.4 }; }; // close to a face
const SEEN = [[4, 9], [9, 12.6], [12.6, 21]]; // when the fight's own camera looks at duel n (hall.js)
const hit = (n, i, before = 1) => (F) => Math.max(SEEN[n][0], F.hits.filter((h) => h.n === n && h.kind !== 'land' && h.t > SEEN[n][0] && h.t < SEEN[n][1])[i].t - before * BEAT); // the i-th blow of duel n that is seen, `before` beats ahead of it
const out = (n) => (F) => F.hits.findLast((h) => h.n === n && h.kind === 'hit').t - 0.5 * BEAT; // the blow that knocks Nyx (0) or Spike (1) down. 'bout' is the fight with both still up, 'nyx' the camera on Nyx (hall.js)
const H = (id, at, rate = 1) => ({ set: 'hall', id, at, rate }), X = (id, at, rate = 1) => ({ set: 'space', id, at, rate });
const STATION = (k, v) => ({ film: { ...v.film, light: 0.5, dark: 0.75 }, eye: [mix(-26, -14, k), mix(15, 11, k), mix(92, 78, k)], look: [-4, -1, 0], fov: 32 });

const QUIET = { say: 'All quiet', tone: 'MINT', core: 1 }, NOISE = { say: 'Noise at section 7', tone: 'AMBER', noise: true }, BREACH = { say: 'Hull breach, section 7', tone: 'RED', spread: 3, way: 0 }, INSIDE = { say: 'Intruders: 4', tone: 'RED', spread: 6, way: 0.3 }, DEEPER = { ...INSIDE, shield: 0.55, spread: 9, way: 0.6 }, LOST = { say: 'Core lost', tone: 'RED', spread: 12, core: 0, power: 0.6, shield: 0.25 }, RESERVE = { say: 'Running on reserve', tone: 'AMBER', spread: 5, core: 0, power: 0.7, shield: 0.25 };
const B = (id, at, rate = 1) => ({ set: 'battle', id, at, rate }), near = (A, dx, dy, dz, lx, ly, lz) => { const p = A.hero.at; return { eye: [p[0] + dx, p[1] + dy, p[2] + dz], look: [p[0] + lx, p[1] + ly, p[2] + lz] }; }; // near: beside our ship
const CALL = { say: 'Distress call sent', tone: 'AMBER', core: 1 }, COME = { ...CALL, say: 'Explorers on their way' }, HELD = { ...CALL, say: 'Explorers held up', tone: 'RED' };
const DECK = { say: 'Boarders on the deck', tone: 'RED', noise: true, spread: 1 };
export const SHOTS = [
  // the calm: a whale and her calf, the station, a quiet planet, our ship among its own
  { beats: 2, black: true },
  { beats: 15, ...B('whales', 0), open: 3 },
  { beats: 10, ...X('quiet', 1.2, 0.8), cam: STATION },
  { beats: 10, ...B('orbs', 0) },
  { beats: 11, ...B('fleet', 0), cam: (k) => ({ eye: [mix(-5, -46, k * k), mix(0.8, 9, k), mix(5.5, 30, k * k)], look: [mix(0, 24, k), mix(0.2, 2, k), mix(0, -14, k)], fov: mix(30, 40, k) }) },
  { beats: 9, ...H('watch', 0), status: QUIET },
  // the enemy
  { beats: 8, ...B('arrive', 0), alert: ['Enemy fleet', 2.67], count: [301, 0, 301, 423] },
  { beats: 8, ...B('bridge', 0), lines: [[1.33, 'captain', 'There they are. Hold the line.']] },
  { beats: 7, ...B('line', 0), count: [301, 423, 301, 423], cam: (k) => ({ eye: [0, 7, mix(168, 148, k)] }) },
  { beats: 3, ...B('clash', 0.4), count: [301, 423, 268, 401], cam: (k) => ({ eye: [mix(-6, 2, k), -6, 52], look: [2, 2, -30], fov: 54 }) },
  { beats: 4, ...B('clash', 1.6), count: [268, 401, 221, 377] },
  { beats: 3, ...B('clash', 4), count: [221, 377, 198, 362], cam: (k) => ({ eye: [mix(18, 10, k), 12, 14], look: [-10, 0, -60], fov: 42 }) },
  // the station calls for help. The explorers hear it and turn home, but monsters hold them up: nobody comes (Phex: "a distress call for support, explorers being delayed by monsters")
  { beats: 8, ...B('bridge', 5), status: CALL, lines: [[0.4, 'captain', HELP]], cam: (k, v, P) => ({ eye: [mix(-3.4, -2.6, k), 9, mix(6.4, 5.4, k)], look: [-0.9, 8.4, -3], fov: 34, focus: 9 }) },
  { beats: 9, ...B('kraken', 0), status: COME, lines: [[0.3, 'raider', COMING, 'radio']] },
  { beats: 5, ...B('kraken', 9 * BEAT), status: HELD },
  // and what it hides: the pirates
  { beats: 8, ...B('land', 0), status: DECK, lines: [[2, 'polar-bear', BOARDERS]] },
  { beats: 6, ...B('deck', (F) => Math.max(0, F.PAW - 4 * BEAT)), status: DECK },
  { beats: 5, ...H('knock', 0.4, 0.85), status: NOISE, cam: (k) => ({ eye: [mix(-8, -7, k), 2.6, mix(-33, -36, k)], look: [2, 8, -58], fov: 40, focus: 40 }) },
  { beats: 4, ...H('knock', 3.25), alert: ['Breach alert', 0.72], cam: (k, v) => ({ eye: [2.5 + (v.eye[0] % 0.2), 1.3 + Math.max(0, v.film.light - 0.85), -27], look: [0, 7.4, -58], fov: 47 }) },
  { beats: 4, screen: 'Breach alert', status: { spread: 8, way: 0, grow: true } },
  { beats: 4, ...H('run', 0.2), status: BREACH },
  { beats: 8, ...H('knock', 5.2), status: BREACH, lines: [[0.67, 'echo', 'Knock knock.']], cam: (k, v, P) => { const g = P.spot('grimm', 'Hip'); return { eye: [1.2, mix(2.4, 3.2, k), mix(-3, -7, k)], look: [0, 6.6, g[2]], fov: mix(24, 27, k), focus: Math.abs(g[2]) + 4 }; } },
  { beats: 2, ...H('knock', 9.4), status: INSIDE, cam: (k, v, P) => { const g = P.spot('grimm', 'Hip'); return { eye: [2.4, 1, g[2] + 9 - k], look: [0.2, 1.9, g[2]], fov: 38, focus: 10 }; } },
  { beats: 2, ...H('run', 1.9), status: INSIDE, cam: (k, v, P) => by(P, 'warrior', -1.6 + 0.6 * k, -0.2, -8, 26) },
  { beats: 2, ...H('grimm', 1), status: INSIDE, cam: (k, v, P) => by(P, 'viktor', 2.1 - 0.4 * k, -0.1, 5.4, 24) },
  { beats: 2, ...H('grimm', 2), status: INSIDE, cam: (k, v, P) => by(P, 'echo', -2.2 + 0.4 * k, -0.1, 5.2, 24) },
  { beats: 8, ...H('grimm', 0.6), status: INSIDE, lines: [[0.67, 'grimm', 'Nothing personal. We just want your core.']] },
  // inside and outside at once
  { beats: 4, ...H('bout', 0.9), status: INSIDE },
  { beats: 3, ...H('bout', hit(0, 2)), status: INSIDE },
  { beats: 3, ...B('clash', 5.2), count: [183, 351, 151, 335], cam: (k, v, A) => ({ ...near(A, 11, 0.8, 3.5, -4, 0.5, -1), fov: 40 }) },
  { beats: 3, ...H('bout', hit(1, 3)), status: INSIDE },
  { beats: 7, ...B('swarm', 0), status: HELD, lines: [[0.4, 'raider', MORE, 'radio']] },
  { beats: 2, ...H('bout', hit(2, 1)), status: DEEPER },
  { beats: 2, screen: 'Core unguarded', status: { spread: 9, way: 0.72, on: 0.25, shield: 0.55 } },
  { beats: 1, ...B('clash', 6.6), count: [117, 316, 104, 306], cam: () => ({ eye: [-40, -14, 6], look: [20, 6, -60], fov: 40 }) },
  { beats: 1, ...H('bout', hit(0, 3, 0.5)), status: DEEPER },
  { beats: 1, ...B('clash', 7.4), count: [104, 306, 88, 295], cam: (k, v, A) => ({ ...near(A, -3, 5, 6, 3, 0, -2), fov: 44 }) },
  { beats: 1, ...H('fight', out(1)), status: DEEPER },
  { beats: 1, ...B('clash', 8.7), count: [88, 295, 71, 284], cam: () => ({ eye: [-10, 20, 0], look: [-30, 2, -76], fov: 48 }) },
  { beats: 1, ...H('grimm', 1.5), status: DEEPER, cam: (k, v, P) => by(P, 'grimm', 0.9, 0.3, 5.6, 17, 0.6) },
  { beats: 1, ...B('clash', 2.4), count: [71, 284, 58, 276], cam: () => ({ eye: [6, 3, 8], look: [30, 4, -40], fov: 30 }) },
  { beats: 1, ...H('nyx', out(0)), status: DEEPER },
  { beats: 1, ...B('clash', 9.2), count: [58, 276, 41, 266], cam: () => ({ eye: [-60, 0, -8], look: [-10, 6, -76], fov: 34 }) },
  { beats: 5, ...H('fight', (F) => F.last - 1.4 * BEAT), status: DEEPER },
  // the core is gone, and with it the shields
  { beats: 4, ...H('core', 0.8), status: LOST },
  { beats: 6, ...H('core', 3.75), status: LOST },
  { beats: 8, ...B('clash', (F) => F.BIG - 0.7, 0.55), count: [29, 260, 2, 231], cam: (k, v, A) => { const p = A.hero.at; return { eye: [p[0] + 16, p[1] + 1.5, p[2] + 11], look: [p[0] - 14, p[1] + 1, p[2] - 14], fov: 44, focus: 900 }; } },
  // afterwards
  { beats: 14, ...H('raid', 0), status: RESERVE, open: 0.8 },
  { beats: 10, ...B('leave', 0), count: [1, 217, 1, 0], run: (F) => F.GO, big: true },
  { beats: 25, ...B('song', 0), open: 1.4, close: 1.2 },
  { beats: 10, black: true, logo: true },
];

// ---- the pirates' short, for the first time somebody meets them (Phex: "store as scene-asset for later")
export const PIRATES = [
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
  { beats: 4, ...H('bout', 0.9), status: INSIDE },
  { beats: 2, ...H('bout', hit(0, 2)), status: INSIDE },
  { beats: 2, ...H('bout', hit(1, 3)), status: INSIDE },
  { beats: 2, ...X('chase', 5.4) },
  { beats: 2, ...H('bout', hit(2, 1)), status: DEEPER },
  { beats: 2, screen: 'Core unguarded', status: { spread: 9, way: 0.72, on: 0.25, shield: 0.55 } },
  { beats: 1, ...H('bout', hit(0, 3, 0.5)), status: DEEPER },
  { beats: 1, ...H('fight', out(1)), status: DEEPER },
  { beats: 1, ...X('chase', 1.2), cam: (k) => ({ eye: [mix(-8, 4, k), 3, 30], look: [2, 2, -40], fov: 50 }) },
  { beats: 1, ...H('grimm', 1.5), status: DEEPER, cam: (k, v, P) => by(P, 'grimm', 0.9, 0.3, 5.6, 17, 0.6) },
  { beats: 1, ...X('chase', 12.25) },
  { beats: 1, ...H('nyx', out(0)), status: DEEPER },
  { beats: 5, ...H('fight', (F) => F.last - 1.4 * BEAT), status: DEEPER },
  { beats: 4, ...H('core', 0.8), status: LOST },
  { beats: 6, ...H('core', 3.75), status: LOST },
  { beats: 13, ...H('raid', 0), status: RESERVE },
  { beats: 11, ...H('raid', 8.67, 0.8), title: ['Nothing personal', 'Chapter one'], close: 1.4, cam: (k, v) => ({ eye: [mix(-2.4, -1.4, k), mix(5.8, 6.4, k), mix(5, 2, k)], look: [0.6, 7.6, -40] }) },
];

// ---- the ship battle's short, for the first fight against other players: two numbers count the ships of both sides, and one of ours is left
const A0 = [301, null, 301, null];
export const BATTLE = [
  { beats: 10, ...B('fleet', 0), open: 1.8, count: A0, cam: (k) => ({ eye: [mix(-5, -46, k * k), mix(0.8, 9, k), mix(5.5, 30, k * k)], look: [mix(0, 24, k), mix(0.2, 2, k), mix(0, -14, k)], fov: mix(30, 40, k) }) },
  { beats: 5, ...B('fleet', 9), count: A0, cam: (k) => ({ eye: [mix(24, 14, k), mix(-10, -4, k), mix(52, 58, k)], look: [-86, 4, -50], fov: 44, focus: 900 }) },
  { beats: 3, ...B('fleet', 14), count: A0, cam: (k) => ({ eye: [mix(4.6, 4, k), 0.7, 4.4], look: [0, 0.1, 0], fov: 27, focus: 7 }) },
  { beats: 7, ...B('arrive', 0), count: [301, 0, 301, 423], alert: ['Enemy fleet', 2.67] },
  { beats: 5, ...B('line', 0), count: [301, 423, 301, 423], cam: (k) => ({ eye: [0, 7, mix(168, 150, k)] }) },
  { beats: 2, ...B('clash', 0.4), count: [301, 423, 268, 401], cam: (k) => ({ eye: [mix(-6, 2, k), -6, 52], look: [2, 2, -30], fov: 54 }) },
  { beats: 3, ...B('clash', 1.6), count: [268, 401, 221, 377] },
  { beats: 2, ...B('clash', 4), count: [221, 377, 190, 362], cam: (k) => ({ eye: [mix(18, 10, k), 12, 14], look: [-10, 0, -60], fov: 42 }) },
  { beats: 2, ...B('clash', 5.2), count: [190, 362, 158, 341], cam: (k, v, A) => ({ ...near(A, 11, 0.8, 3.5, -4, 0.5, -1), fov: 40 }) },
  { beats: 1, ...B('clash', 6.6), count: [158, 341, 141, 330], cam: () => ({ eye: [-40, -14, 6], look: [20, 6, -60], fov: 40 }) },
  { beats: 1, ...B('clash', 3.1), count: [141, 330, 122, 318], cam: () => ({ eye: [30, 16, 10], look: [-20, -6, -50], fov: 38 }) },
  { beats: 1, ...B('clash', 7.4), count: [122, 318, 104, 306], cam: (k, v, A) => ({ ...near(A, -3, 5, 6, 3, 0, -2), fov: 44 }) },
  { beats: 1, ...B('clash', 8.7), count: [104, 306, 86, 295], cam: () => ({ eye: [-10, 20, 0], look: [-30, 2, -76], fov: 48 }) },
  { beats: 0.5, ...B('clash', 2.4), count: [86, 295, 76, 290], cam: () => ({ eye: [6, 3, 8], look: [30, 4, -40], fov: 30 }) },
  { beats: 0.5, ...B('clash', 9.2), count: [76, 290, 65, 284], cam: () => ({ eye: [-60, 0, -8], look: [-10, 6, -76], fov: 34 }) },
  { beats: 0.5, ...B('clash', 5.9), count: [65, 284, 57, 278], cam: (k, v, A) => ({ ...near(A, 5, 0.4, 2.4, 0, 0, 0), fov: 30 }) },
  { beats: 0.5, ...B('clash', 7.9), count: [57, 278, 46, 271], cam: () => ({ eye: [50, -10, 0], look: [0, 6, -50], fov: 34 }) },
  { beats: 0.5, ...B('clash', 4.7), count: [46, 271, 37, 266], cam: () => ({ eye: [-20, -18, 10], look: [10, 10, -50], fov: 32 }) },
  { beats: 0.5, ...B('clash', 9.9), count: [37, 266, 29, 260], cam: () => ({ eye: [-30, 8, -8], look: [-24, 4, -84], fov: 40 }) },
  { beats: 6, ...B('clash', (F) => F.BIG - 0.5, 0.55), count: [29, 260, 2, 231], cam: (k, v, A) => { const p = A.hero.at; return { eye: [p[0] + 16, p[1] + 1.5, p[2] + 11], look: [p[0] - 14, p[1] + 1, p[2] - 14], fov: 44, focus: 900 }; } },
  { beats: 15, ...B('after', 0), open: 1.2, count: [1, 217, 1, 217], big: true },
  { beats: 1, black: true },
  { beats: 9, black: true, logo: true },
];

// needs: the sets it is made of    sound: media/films/<name>.mp3, all of it in one file    mb: what is loaded the first time (tests/test-film.html measures it)
// beat: a beat's length in seconds, where it isn't BEAT
export const FILMS = {
  opening: { shots: SHOTS, needs: ['intro', 'armada'], title: 'Last Man Standing', about: 'How it begins: the whales, the fleets, and the night the pirates came.', mb: 62 },
  pirates: { shots: PIRATES, needs: ['intro'], title: 'Nothing personal', about: 'The pirates come aboard.', mb: 41 },
  battle: { shots: BATTLE, needs: ['armada'], title: 'Fleet against fleet', about: 'Your first fight against other players.', mb: 4 },
  newyear: { shots: NEWYEAR, needs: ['party'], beat: NY_BEAT, title: 'Happy New Year', about: 'The crew lands on the fun planet, minutes before midnight. Then it is your turn to dance.', mb: 152, lightMb: 46, moreMb: 69 },
  concert: { shots: CONCERT, needs: ['concert'], beat: CONCERT_BEAT, title: 'The New Year\'s concert', about: 'A golden hall on a river of stars, a waltz and a march. Ivan has one note to play.', mb: 134, lightMb: 83 },
};

export function cutOf(intro, list, F, beat = BEAT) {
  let from = 0; const shots = list.map((s) => { const secs = s.beats * beat, one = { ...s, from, secs, at: typeof s.at === 'function' ? s.at(F) : s.at, run: s.run?.(F) }; from += secs; return one; });
  return { shots, secs: from, hits: F.hits ?? [], stay: null, // stay: a shot that goes on past its end, for as long as it is set (a player dances on)
    show(t, faces, lens = null) { // lens(v, shot): the person's own turn of the camera (look.js)
      const on = this.stay && t >= this.stay.from ? this.stay : null; if (!on) t = Math.max(0, Math.min(from - 1e-4, t)); const s = on ?? shots.findLast((x) => t >= x.from), at = t - s.from; if (!s.black && !s.screen) { intro.clock = t; const own = s.cam ? (v, P) => s.cam(ease(at / s.secs) * 0.5 + at / s.secs * 0.5, v, P) : null; intro.view(s, s.at + at * s.rate, faces, lens ? (v, P) => lens(own ? { ...v, ...own(v, P) } : v, s) : own); }
      return { shot: s, at };
    } };
}
