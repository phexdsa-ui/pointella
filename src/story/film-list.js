// The shelf's list, games/films.json: what the Films page shows, in that order. It is in the app and on the site; the app reads the site's one too (Phex, 2026-12-31: "can the film app
// simply read a list to extend easy? hosted on the server"), so a film that is newer than the app stands on its shelf at once. No DOM: Node reads it.
//   { v: 1, films: [{ id, title, about, secs, mb, lightMb?, moreMb?, film?, from?, branch? }] }     film: another film's id, from: 'dance' = where in it one begins (Dance as Ivan)
//                        branch: 'preview-<branch>', a film that is not merged yet: the app can try it from that branch's signed preview build (Phex: "could code run from a branch?")
//   readList(x)          what of it can be used, [] for nonsense: it comes over the net, so only plain words and numbers are taken
//   canPlay(entry)       has this version the film?
//   join(own, hosted)    the site's order; what we have in our own words, the rest as the site says it, marked fresh; ours that the site does not name yet at the end.
//                        A film on a branch that only our own list names is fresh too, with its picture here (here)
//   wrongs(list)         an entry that does not say what the film is, for tests/check-lists.mjs
import { FILMS } from './shots.js';
import { isFilm, lengthOf } from './film-file.js';

const words = (t, most) => (typeof t === 'string' ? t.trim().slice(0, most) : ''), num = (x) => (Number.isFinite(x) && x > 0 && x < 1e5 ? x : 0);
export function readList(x) {
  const seen = new Set(), out = []; if (x?.v !== 1 || !Array.isArray(x.films)) return out;
  for (const f of x.films.slice(0, 200)) {
    if (!f || typeof f.id !== 'string' || !/^[a-z][a-z0-9-]{0,40}$/.test(f.id) || seen.has(f.id) || !words(f.title, 60) || (f.branch !== undefined && !/^preview-[A-Za-z0-9._-]{1,100}$/.test(f.branch))) continue; seen.add(f.id);
    out.push({ id: f.id, film: typeof f.film === 'string' ? f.film : f.id, from: f.from === 'dance' ? 'dance' : null, title: words(f.title, 60), about: words(f.about, 200), secs: num(f.secs), mb: num(f.mb), lightMb: num(f.lightMb), moreMb: num(f.moreMb), branch: f.branch ?? null });
  }
  return out;
}
export const canPlay = (f) => isFilm(f.film) && (f.from !== 'dance' || FILMS[f.film].shots.some((s) => s.play));
export function join(own, hosted) {
  const mine = new Map(own.filter(canPlay).map((f) => [f.id, f])), out = hosted.map((f) => mine.get(f.id) ?? { ...f, fresh: !canPlay(f) });
  return [...out, ...own.filter((f) => !hosted.some((h) => h.id === f.id)).map((f) => (canPlay(f) ? f : { ...f, fresh: true, here: true }))];
}
export function wrongs(list) {
  const bad = []; for (const f of list) {
    if (f.branch) { if (canPlay(f)) bad.push(`${f.id}: it is in src/story/shots.js now, take "branch" out`); continue; }
    if (!canPlay(f)) { bad.push(`${f.id}: no such film in src/story/shots.js`); continue; } const F = FILMS[f.film], is = { ...(f.from ? {} : { title: F.title, about: F.about, secs: Math.round(lengthOf(f.film)) }), mb: F.mb, ...(F.lightMb ? { lightMb: F.lightMb } : {}), ...(F.moreMb ? { moreMb: F.moreMb } : {}) };
    for (const [k, v] of Object.entries(is)) if (f[k] !== v) bad.push(`${f.id}: "${k}" should be ${JSON.stringify(v)}`);
  }
  for (const id of Object.keys(FILMS)) if (!list.some((f) => f.id === id)) bad.push(`${id} is missing: { "id": "${id}", "title": ${JSON.stringify(FILMS[id].title)}, "about": ${JSON.stringify(FILMS[id].about)}, "secs": ${Math.round(lengthOf(id))}, "mb": ${FILMS[id].mb}${FILMS[id].lightMb ? `, "lightMb": ${FILMS[id].lightMb}` : ''}${FILMS[id].moreMb ? `, "moreMb": ${FILMS[id].moreMb}` : ''} }`);
  return bad;
}
