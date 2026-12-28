// A designed ship as a file (docs/ship-designer.md, src/studio/file.js). No DOM: the page and tools/model-kit/spheres.mjs read it.
//
//   shipFile(ship, { template }, was)   the file: { kind: 'pointella-ship', form, id, title, base: { template }, ship: { weapon, paint, parts } }
//                                       was: the file it was opened from, whose id, story and other keys are kept
//   readShip(text)                      { ship, file } or { error }. A ship saved before there was a form (all keys side by side) opens too
import { open, wrap } from '../../studio/file.js';
import { tidyShip } from './parts.js';

export function shipFile(ship, { template } = {}, was = {}) {
  const { title, ...rest } = tidyShip(ship); return wrap('ship', rest, { title, base: { ...was.base, ...(template ? { template } : {}) } }, was);
}
export function readShip(text) {
  let x = text; if (typeof text === 'string') try { x = JSON.parse(text); } catch { return { error: 'This is not a studio file' }; }
  if (x && !Array.isArray(x) && x.form === undefined && (x.kind === 'pointella-ship' || x.kind === undefined) && Array.isArray(x.parts)) { const ship = tidyShip(x); return ship ? { ship, file: shipFile(ship) } : { error: 'There is no ship in this file' }; }
  const f = open(x, 'ship'); if (f.error) return f; const ship = tidyShip({ ...f.content, title: f.file.title });
  return ship ? { ship, file: f.file } : { error: 'There is no ship in this file' };
}
