// A story scene as something to edit and to keep (docs/story-scene.md, "The editor"). No DOM: the page and Node read it.
//   A scene is what makeScene (scene.js) returns, less its seed: { mode, left, right, ships, lines, boss?, teams?, story? }
//   a line: { side, text, mood?, at? (a story: its second), by? ('person' or 'ai': who wrote it last; none: from the generator), show?, from? }
//   from: the chapter of a character's story it was taken from (borrow.js)
//   show: the camera points at a place while the line is said (src/engine/point-out.js): { x, y (0..1 of the picture), near (0..1), what? (PLACES: what is to be built there) }
//
//   tidyScene(x, { bosses })     only what can be played; null when there is no scene in it. bosses: [{ id, name }] there are
//   checkScene(scene)            [finding] (src/studio/file.js); at: { line } or { lines: [...] }
//   changeMode(scene, fresh)     the scene as another kind: people and words stay, ships and boss come from `fresh` (makeScene)
//   sceneFile(scene, { title, story, seed }, was), readScene(text, { bosses })   the file, and back: { scene, file } or { error }
//   briefFor(file)               what to give an AI with the file, so what comes back opens here: our rules for a scene, and the file
//   takeBack(lines, i, before)   line i an AI wrote, not wanted: as it was before, or gone
import { RIGGED } from '../chars/cast/rigged.js';
import { SHIPS, SHIP_TEAMS } from '../ships/ships.js';
import { BUILDS } from '../builds/builds.js';
import { LINE_MOODS } from '../chars/voices/moods.js';
import { VOICES, hasVoice } from '../chars/voice.js';
import { PRESETS } from '../plugins/presets.js';
import { finding, open, wrap, write } from '../studio/file.js';

export const MODES = { flyby: ['Flyby', 'ships'], boss: ['Boss fight', 'monster'], core: ['Core boss', 'st-forge'], story: ['Battle story', 'guide'] };
export const MOODS = Object.keys(PRESETS).filter((id) => id !== 'disgust'); // those a voice is recorded in and the eyes live in (talk.js LIFE)
export const LIMITS = Object.freeze({ lines: 40, text: 220, long: 120, ships: Object.freeze({ flyby: [0, 10], boss: [1, 8] }) });
export const PLACES = ['solar', 'drill', 'station', 'turret', 'reactor', 'shipyard', 'dock', 'portal', 'grid', 'network'].map((id) => ({ id, title: BUILDS[id].title, icon: BUILDS[id].icon }));
export const SHOW = Object.freeze({ x: 0.5, y: 0.27, near: 0.5, low: 0.55 }); // where a new one points; low: under it the two people sit
export const sidesOf = (S, who) => ['left', 'right'].filter((s) => S[s] === who);
const has = (T, k) => typeof k === 'string' && Object.hasOwn(T, k), part = (x, d = 0.5) => (Number.isFinite(x) ? Math.round(Math.max(0, Math.min(1, x)) * 1000) / 1000 : d), side = (x) => (x === 'right' ? 'right' : 'left');
const words = (x) => String(x ?? '').replace(/<[^>]*>|[<>]/g, '').replace(/\s+/g, ' ').trimStart().slice(0, LIMITS.text);

const tidyShow = (s) => ({ x: part(s.x, SHOW.x), y: Math.min(SHOW.low, part(s.y, SHOW.y)), near: part(s.near, SHOW.near), ...(PLACES.some((p) => p.id === s.what) ? { what: s.what } : {}) });

const tidyFrom = (f, who, text) => (f && typeof f === 'object' && f.who === who && f.text === text && Number.isInteger(f.chapter) && f.chapter >= 0 && Number.isInteger(f.line) && f.line >= 0 ? { from: { who, chapter: f.chapter, line: f.line, text } } : {}); // other words, or said by somebody else: the scene's own line

export function tidyScene(x, { bosses = null } = {}) {
  if (!x || !Array.isArray(x.lines) || !has(RIGGED, x.left) || !has(RIGGED, x.right)) return null;
  const mode = has(MODES, x.mode) ? x.mode : 'flyby', fleets = mode === 'core' || mode === 'story', ships = (Array.isArray(x.ships) ? x.ships : []).filter((f) => has(SHIPS, f?.ship)), out = { mode, left: x.left, right: x.right };
  if (fleets) { out.ships = ships.slice(0, 16).map((f) => ({ ship: f.ship, team: f.team ? 1 : 0, slot: Math.max(0, Math.min(7, Math.round(f.slot) || 0)), wobble: part(f.wobble) })); if (!out.ships.length) return null; }
  else out.ships = ships.slice(0, LIMITS.ships[mode][1]).map((f) => (mode === 'boss' ? { ship: f.ship, at: part(f.at), radius: part(f.radius), height: part(f.height), speed: part(f.speed), dir: f.dir < 0 ? -1 : 1 }
    : { ship: f.ship, dir: f.dir < 0 ? -1 : 1, depth: part(f.depth), height: part(f.height), speed: part(f.speed), at: part(f.at), bank: Math.round(Math.max(-1, Math.min(1, Number(f.bank) || 0)) * 1000) / 1000 }));
  out.lines = x.lines.filter((l) => l && typeof l === 'object').slice(0, LIMITS.lines).map((l) => ({ side: side(l.side), text: words(l.text), ...(MOODS.includes(l.mood) ? { mood: l.mood } : {}), ...(mode === 'story' ? { at: Number.isFinite(l.at) ? Math.round(Math.max(0, Math.min(90, l.at)) * 10) / 10 : 0 } : {}), ...(l.by === 'ai' || l.by === 'person' ? { by: l.by } : {}), ...(l.show && typeof l.show === 'object' ? { show: tidyShow(l.show) } : {}), ...tidyFrom(l.from, x[side(l.side)], words(l.text)) }));
  if (mode === 'story') out.lines.sort((a, b) => a.at - b.at);
  if (mode === 'boss') { const B = bosses ? bosses.find((b) => b.id === x.boss?.id) ?? bosses[0] : x.boss; if (!B?.id) return null; out.boss = { id: String(B.id), name: words(B.name), x: part(x.boss?.x), y: part(x.boss?.y) }; }
  if (fleets) {
    const ids = SHIP_TEAMS.map((t) => t.id), a = ids.includes(x.teams?.[0]) ? x.teams[0] : ids[0], b = ids.includes(x.teams?.[1]) && x.teams[1] !== a ? x.teams[1] : ids.find((t) => t !== a);
    out.teams = [a, b]; out.boss = { id: 'vault', name: 'The vault', x: 0.5, y: part(x.boss?.y) };
  }
  if (mode === 'story') { // its clock is the story's own (scene.js STORY_BEATS), handed on as it came
    const B = x.story?.beats; if (!B || !['standoff', 'appear', 'turn', 'fight', 'flee', 'gone', 'end'].every((k) => Number.isFinite(B[k]))) return null;
    out.story = { beats: { ...B }, blasts: (x.story.blasts ?? []).filter((b) => Number.isInteger(b?.flight) && out.ships[b.flight] && Number.isFinite(b.at)).map(({ flight, at }) => ({ flight, at })) };
  }
  return out;
}

const said = (text) => 0.4 + text.length / 38; // about the seconds a line is typed in
export function checkScene(S) {
  const out = [], L = S.lines, on = (i) => `Line ${i + 1}`;
  if (!L.length) out.push(finding('wrong', 'Nobody says anything yet'));
  L.forEach((l, i) => {
    if (!l.text.trim()) out.push(finding('wrong', `${on(i)} has no words`, { line: i }));
    else if (l.text.length > LIMITS.long) out.push(finding('look', `${on(i)} is long: ${l.text.length} letters, up to ${LIMITS.long} read well`, { line: i }));
    if (S.mode === 'story') { const nx = L[i + 1]; if (nx && nx.at - l.at < said(l.text)) out.push(finding('look', `${on(i + 1)} comes before line ${i + 1} is said`, { line: i + 1 })); if (l.at > S.story.beats.end) out.push(finding('look', `${on(i)} comes after the end of the battle`, { line: i })); }
  });
  if (S.left === S.right) out.push(finding('look', `${RIGGED[S.left].title} talks to themselves`));
  else if (L.length > 1) for (const s of ['left', 'right']) if (!L.some((l) => l.side === s)) out.push(finding('look', `${RIGGED[S[s]].title} never says a word`));
  const mute = L.flatMap((l, i) => (l.text.trim() && !hasVoice(S[l.side], l.text) ? [i] : [])); if (mute.length) out.push(finding('look', mute.length === L.length ? 'No line has a voice yet: they are typed without sound' : `${mute.length === 1 ? `${on(mute[0])} has` : `${mute.length} lines have`} no voice yet: typed without sound`, { lines: mute }));
  return out.sort((a, b) => (b.how === 'wrong') - (a.how === 'wrong'));
}

export function changeMode(S, fresh) {
  const n = S.lines.length, end = fresh.story?.beats.gone ?? 0;
  const lines = S.lines.map(({ at, ...l }, i) => (fresh.mode === 'story' ? { ...l, at: Math.round((1 + i * Math.min(4, (end - 3) / Math.max(1, n))) * 10) / 10 } : l));
  return tidyScene({ ...fresh, left: S.left, right: S.right, lines });
}

export function sceneFile(S, { title, story, seed } = {}, was = {}) { return wrap('scene', tidyScene(S), { title, story, base: seed === undefined ? was.base : { ...was.base, seed } }, was); }
export function readScene(text, { bosses = null } = {}) {
  let x = text; if (typeof x === 'string') { const from = x.indexOf('{'), to = x.lastIndexOf('}'); if (from >= 0 && to > from) x = x.slice(from, to + 1); } // an AI likes to put words round it
  const f = open(x, 'scene'); if (f.error) return f; const scene = tidyScene(f.content, { bosses }); return scene ? { scene, file: f.file } : { error: 'There is no scene in this file' };
}

export function takeBack(lines, i, before = []) {
  const old = before[i], out = lines.slice(); if (old && old.text !== lines[i].text) out[i] = { ...old, ...(lines[i].at === undefined ? {} : { at: lines[i].at }) }; else out.splice(i, 1); return out;
}

export function briefFor(file) {
  const S = file.scene, who = (s) => `${s}: ${RIGGED[S[s]].title}. Voice: ${VOICES[S[s]]?.desc ?? 'none yet'}`, tone = Object.keys(LINE_MOODS).slice(0, 5).map((t) => `"${t.replace('{n}', '6').replace('{boss}', 'Kraken')}" (${LINE_MOODS[t]})`).join(', ');
  return `This is a scene for Pointella's story mode: two people in frames at the bottom left and right talk, ships fly behind them. Suggest better or more lines for it.

The people:
- ${who('left')}
- ${who('right')}

Our rules:
- Give back the whole file as JSON, nothing cut. Change only "scene.lines"${file.story ? '' : ' and, if it helps, "story" (what happens, in a few sentences)'}.
- Put "by": "ai" on each line you change or add, and leave the others as they are, also their "by" and "from" (a line taken from their own story).
- A line: { "side": "left" or "right", "text": "...", "mood": one of ${MOODS.join(', ')}${S.mode === 'story' ? ', "at": the second it comes, in rising order' : ''} }. At most ${LIMITS.lines} lines.
- A line may point the camera at a place while it is said: "show": { "x": 0 to 1 across the picture, "y": 0 to ${SHOW.low} down it, "near": 0 to 1, "what": what is to be built there, one of ${PLACES.map((p) => p.id).join(', ')}, or left out for a ring alone }. Only where the words are about a place.
- Short spoken sentences, best under 80 letters, never over ${LIMITS.long}. Plain English, no emoji, no stage directions, no names of real people, companies or other games.
- They sound like this: ${tone}.${S.mode === 'story' ? `\n- The battle's clock (seconds): ${Object.entries(S.story.beats).map(([k, v]) => `${k} ${v}`).join(', ')}. Lines have to fit what happens then.` : ''}

The file:
${write(file)}`;
}
