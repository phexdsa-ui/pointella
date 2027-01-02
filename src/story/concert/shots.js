// The concert film, shot by shot (docs/concert-film.md). A shot begins on a bar of the music (score.js), so its cuts follow the notes. No three.js here: Node reads it too.
import { FILM_LINES } from '../film-lines.js';
import { END, I, M, march, W1, W2 } from './score.js';
const w1 = (bar) => W1[bar * 3], w2 = (bar) => W2[bar * 3], m = (bar) => march(bar * 4), [WAITS, WISH] = [FILM_LINES.warrior, FILM_LINES.future].map((l) => l.at(-1)[0]);
// [when it begins, the scene, more]   hit: [it waits, it plays on]: the viewer's own note (../strike.js), the beater is raised and falls
const LIST = [
  [0, 'river', { open: 1.6 }], [5.4, 'tuning'], [7.7, 'queen'], [10.5, 'baton'], [M.intro, 'horn'], [I[9], 'bows'], [I[13], 'waits', { lines: [[0.5, 'warrior', WAITS]] }], [I[22], 'pizz'],
  [w1(0), 'cellos'], [w1(4), 'leads'], [w1(8), 'whales'], [w1(12), 'concertmaster'], [w1(15), 'over'], [w1(17), 'still'], [w1(19), 'harp'], [w1(23), 'swell'],
  [M.stop, 'silence'], [M.stop + 2.1, 'eyes'], [M.stop + 4.2, 'brow'], [M.stop + 5.4, 'lifts'], [M.ding - 1.1, 'ding', { hit: [0.72, 0.96] }], [M.ding + 0.62, 'wave'], [M.bell - 0.05, 'bell'], [M.go - 1.35, 'sweep'],
  [M.go, 'go'], [w2(3), 'outside'], [w2(6), 'proud'], [w2(9), 'storm'], [w2(12), 'brass'], [w2(15), 'tutti'], [w2(18), 'finish'], [M.last + 0.9, 'thanks'], [M.last + 3.3, 'wish', { lines: [[0.25, 'future', WISH]] }],
  [M.march, 'snare'], [m(2), 'fanfare'], [m(4), 'clapping'], [m(6), 'queenclaps'], [m(8), 'winds'], [m(10), 'hall'], [m(12), 'rings'], [m(14), 'together'], [m(16), 'crew'], [m(18), 'last'], [M.mend + 2.4, 'home', { title: ['Happy New Year', '2027'], gold: true, high: true, close: 0.8 }],
  [END - 8, null, { black: true, logo: true }],
];
export const CONCERT_BEAT = 1;
export const CONCERT = LIST.map(([from, id, more], i) => ({ beats: (LIST[i + 1]?.[0] ?? END) - from, ...(id ? { set: 'concert', id, at: 0, rate: 1 } : {}), ...more }));
