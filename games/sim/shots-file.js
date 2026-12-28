// Camera samples as a file (docs/lms/battles.md, "Camera samples"; src/studio/file.js). No DOM: the editor and tools/shots-put.mjs use it.
//   shotsFile(list, was)   { kind: 'pointella-shots', ..., shots: { list: [sample, ...] } }     a sample: games/lms/shots.js
//   readShots(text)        { list, file } or { error }. Also reads the bare list Copy gave before there was a file (file: null)
//   added(list, more)      list with those of more it does not have yet
import { clean } from '../lms/shots.js';
import { open, wrap } from '../../src/studio/file.js';

const put = (list) => (Array.isArray(list) ? list.map(clean).filter(Boolean) : []);
export const shotsFile = (list, was = {}) => wrap('shots', { list: put(list) }, { id: was.id ?? 'shots', title: was.title ?? 'Camera samples' }, was);
export function readShots(text) {
  let x = text; if (typeof text === 'string') try { x = JSON.parse(text); } catch { return { error: 'There are no camera samples in it' }; }
  const f = Array.isArray(x) ? { content: { list: x }, file: null } : open(x, 'shots'); if (f.error) return f;
  const list = put(f.content.list); return list.length ? { list, file: f.file } : { error: 'There are no camera samples in it' };
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const added = (list, more) => more.reduce((all, q) => (all.some((o) => same(o, q)) ? all : [...all, q]), [...list]);
