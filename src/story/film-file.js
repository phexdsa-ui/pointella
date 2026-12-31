// What a person says about a film, as a studio file (docs/studio.md, "A film in it"): for each shot a mark, a note, and the camera turned by hand. No DOM, so Node reads it too.
//   { kind: 'pointella-film', …, base: { film: 'newyear' }, film: { shots: { 15: { at: 47, is: 'party ask', mark: 'again', note: '…', turn: [0.2, 0, 1.1] } } } }
//     the number is the shot's place in its list (src/story/shots.js, from 0); at, is: where it was and what it shows, so that a list that changed since is noticed
//     mark   'good', 'again' (somebody should look at it again) or 'new' (make it new)      turn   [yaw, pitch, nearer] as in shots.js: put into the shot there, everybody sees it so
//   shotsOf(film)            [{ n, from, secs, is, title, says, camera }]   camera: false where nothing is filmed (a dark screen, the station's display)
//   tidyFilm(film, content)  only what can be      filmFile(film, content, was)   the file      readFilm(text) -> { film, content, file } or { error }
//   checkFilm(film, content) what is left to do, findings as every tool's (src/studio/file.js), at: { shot }
import { finding, open, wrap } from '../studio/file.js';
import { BEAT, FILMS } from './shots.js';

export const MARKS = { good: 'Good', again: 'Look again', new: 'Make it new' };
export const TURN = { yaw: 2, pitch: 2, near: 1.8 };
const WORDS = {
  'battle whales': 'The whales', 'space quiet': 'The station', 'battle orbs': 'The quiet planet', 'battle fleet': 'Our fleet', 'hall watch': 'The guard', 'battle arrive': 'They arrive', 'battle bridge': 'The bridge', 'battle line': 'Line against line',
  'battle clash': 'The battle', 'battle kraken': 'The kraken', 'battle land': 'Raiders land', 'battle deck': 'On the deck', 'hall knock': 'Knock knock', 'hall run': 'The crew runs', 'hall grimm': 'Grimm', 'hall bout': 'The fight', 'hall fight': 'Knocked down', 'hall nyx': 'Nyx',
  'battle swarm': 'More monsters', 'hall core': 'The star core', 'hall raid': 'After the raid', 'battle leave': 'They leave', 'battle song': 'The whales come back', 'space chase': 'The chase', 'battle after': 'One is left',
  'party space': 'A planet that shines', 'party land': 'The landing', 'party ramp': 'Down the ramp', 'party awe': 'They look up', 'party reveal': 'The party', 'party party': 'Everybody dances', 'party ride': 'The coaster', 'party ask': 'Future asks', 'party grump': 'Ivan sulks', 'party queen': 'The queen',
  'party count': 'Ten to go', 'party sky': 'Midnight', 'party cheer': 'They cheer', 'party whales': 'Whales in the fireworks', 'party coax': 'Just one step', 'party solo': 'Ivan dances', 'party all': 'The same steps', 'party face': 'The wink', 'party away': 'Up and away', 'party planet': 'Happy New Year', 'party play': 'Your turn to dance',
};
const isOf = (s) => (s.black ? (s.logo ? 'logo' : 'dark') : s.screen ? 'display' : `${s.set} ${s.id}`), high = (t) => t[0].toUpperCase() + t.slice(1), plain = (t, most) => (typeof t === 'string' ? t.replace(/[<>]/g, '').trim().slice(0, most) : '');
export const isFilm = (id) => typeof id === 'string' && Object.hasOwn(FILMS, id);
export const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
export function shotsOf(film) {
  const F = FILMS[film]; let from = 0;
  return F.shots.map((s, n) => { const secs = s.beats * (F.beat ?? BEAT), is = isOf(s), one = { n, from, secs, is, title: is === 'logo' ? 'The name' : is === 'dark' ? 'Dark' : is === 'display' ? s.screen : WORDS[is] ?? high(s.id), says: (s.lines ?? []).map((l) => l[2]), camera: !s.black && !s.screen, play: !!s.play }; from += secs; return one; });
}
export const lengthOf = (film) => shotsOf(film).reduce((n, s) => n + s.secs, 0);

const round = (x) => Math.round(x * 1000) / 1000, inside = (x, a, b) => Math.max(a, Math.min(b, x));
export function tidyTurn(turn, had = false) { // had: the shot list has turned it already, so 'as it was' says something too
  if (!Array.isArray(turn) || turn.length !== 3 || !turn.every(Number.isFinite)) return null;
  const t = [round(inside(turn[0], -TURN.yaw, TURN.yaw)), round(inside(turn[1], -TURN.pitch, TURN.pitch)), round(inside(turn[2], 1, TURN.near))]; return had || t[0] || t[1] || t[2] !== 1 ? t : null;
}
export function tidyFilm(film, content) {
  const list = shotsOf(film), shots = {};
  for (const s of list) {
    const x = content?.shots?.[s.n]; if (!x || typeof x !== 'object') continue; const mark = Object.hasOwn(MARKS, x.mark) ? x.mark : null, note = plain(x.note, 1200), turn = s.camera ? tidyTurn(x.turn, !!FILMS[film].shots[s.n].turn) : null; if (!mark && !note && !turn) continue;
    shots[s.n] = { at: Number.isFinite(x.at) ? round(x.at) : round(s.from), is: plain(x.is, 40) || s.is, ...(mark ? { mark } : {}), ...(note ? { note } : {}), ...(turn ? { turn } : {}), ...(x.by === 'ai' ? { by: 'ai' } : {}) };
  }
  return { ...(content && typeof content === 'object' ? content : {}), shots };
}
export const filmFile = (film, content, was = {}) => wrap('film', tidyFilm(film, content), { id: was.id ?? `film-${film}`, title: was.title ?? FILMS[film].title, story: was.story, base: { ...was.base, film } }, was);
export function readFilm(text) {
  const r = open(text, 'film'); if (r.error) return r; const film = r.file.base?.film; if (!isFilm(film)) return { error: 'This file does not say which film it is about' };
  const content = tidyFilm(film, r.content); return { film, content, file: { ...r.file, film: content } };
}
export function checkFilm(film, content) {
  const out = []; for (const s of shotsOf(film)) {
    const x = content.shots[s.n]; if (!x) continue; const at = { shot: s.n }, who = `${clock(s.from)} ${s.title}`;
    if (x.is !== s.is) out.push(finding('look', `${who}: another shot was here when this was written (${x.is})`, at));
    if (x.mark === 'new') out.push(finding('wrong', `${who}: make it new`, at)); else if (x.mark === 'again') out.push(finding('look', `${who}: look again`, at));
  } return out;
}
