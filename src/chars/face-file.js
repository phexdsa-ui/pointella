// One character's face as a file (docs/characters.md, "The Face tool"; src/studio/file.js). No DOM and no 3D library: the Face tool
// and tools/face-put.mjs read it.
//   faceFile(who, tune, { title }, was)   { kind: 'pointella-face', form, id, title, base: { who }, face: { marks, moods, talk } }; was: the file
//                                         it was opened from, whose id, story and other keys are kept
//   readFace(text)      { who, tune, file } or { error }. Also opens a face.js, as the tool saved it before and as the repo has it (it is read, never
//                       run); who: null when it does not say whose it is
import { RIGGED } from './cast/rigged.js';
import { MOODS, MOOD_PARTS, tidyTune } from './face-tune.js';
import { open, wrap } from '../studio/file.js';

const num = (x) => Number.isFinite(x) && Math.abs(x) < 10, pts = (a, n) => (Array.isArray(a) && a.length && a.every((p) => Array.isArray(p) && p.length === n && p.every(num)) ? a.map((p) => p.slice()) : null);
const only = (o, keys) => Object.fromEntries(Object.entries(o ?? {}).filter(([k, v]) => keys.includes(k) && num(v)));
const MARKS = ['seam', 'corner', 'cx', 'chin', 'eye', 'brow', 'jawWidth', 'depth', 'chinFade', 'lidSkin'];
export function cleanTune(x) { // only what the face rig knows; null when there are no points in it
  if (!x || typeof x.marks !== 'object' || !x.marks) return null; const read = { seamLine: (v) => { const L = pts(v, 2); return L?.length > 1 ? L : null; }, eyes: (v) => { const E = pts(v, 6); return E?.length < 3 ? E : null; } };
  const marks = Object.fromEntries(Object.entries(x.marks).map(([k, v]) => [k, read[k] ? read[k](v) : MARKS.includes(k) && num(v) ? v : null]).filter(([, v]) => v !== null)); // in the file's order
  if (!Object.keys(marks).length) return null; const parts = ['strength', ...MOOD_PARTS.map((p) => p[0])];
  return tidyTune({ marks, moods: Object.fromEntries(MOODS.filter((m) => x.moods?.[m] && typeof x.moods[m] === 'object').map((m) => [m, only(x.moods[m], parts)])), talk: only(x.talk, ['jaw', 'lips']) });
}

export function faceFile(who, tune, { title = who } = {}, was = {}) { return wrap('face', tidyTune(tune), { id: was.id ?? who, title: was.title ?? title, base: { ...was.base, who } }, was); }
export function readFace(text) {
  const js = typeof text === 'string' && text.match(/^\s*(?:\/\/([^\n]*)\n\s*)*export default (\{[\s\S]*\});?\s*$/);
  if (js) {
    let x = null; try { x = JSON.parse(js[2].replace(/([{,]\s*)([A-Za-z]\w*)\s*:/g, '$1"$2":').replace(/,(\s*[}\]])/g, '$1')); } catch { return { error: 'This face file cannot be read' }; }
    const tune = cleanTune(x), name = text.match(/\/\/ (.+?)'s face/)?.[1], who = Object.keys(RIGGED).find((id) => RIGGED[id].title === name) ?? null; return tune ? { who, tune, file: null } : { error: 'There is no face in this file' };
  }
  const f = open(text, 'face'); if (f.error) return f; const who = f.file.base?.who, tune = cleanTune(f.content);
  if (typeof who !== 'string' || !Object.hasOwn(RIGGED, who) || !RIGGED[who].tune) return { error: 'This file is for a character that is not here' };
  return tune ? { who, tune, file: f.file } : { error: 'There is no face in this file' };
}
