// How far a piece of gear is off the place pieces.js gives it, on one character (docs/designer.md). The Character designer
// sets it, fits.js keeps it, and every page that dresses a character uses it (pieces.js makePiece).
//   FITS[who][piece] = { move: [x, y, z], turn: [x, y, z], size }   what is left out stays as it is
//        move   along the piece's own axes, world units (a character is about 10 tall). On the body: x to the character's
//               left, y up, z forward. In the hand: y along the handle
//        turn   degrees about the same axes, about the point it hangs by (for a thing in the hand: the fist)
//        size   a factor
//        A pair (shoulder pads) is set by its left one, the right one is the mirror of it.
//   tidyFit(n), tidyFits(all)     only what counts, rounded and within LIMITS; null when nothing is left
//   fitsText(all)                 the file fits.js
//   baseOf(part), placePart(part, base, n)   a made part's own place, and the part moved from there
//   turnOf(n, mirrored), setTurn(n, q, mirrored)   its turn as a quaternion, and back
import * as THREE from 'three';
import { GEAR, canWear } from './gear.js';

export const LIMITS = Object.freeze({ move: 4, size: Object.freeze([0.4, 2.2]) });
const D = Math.PI / 180, num = (x) => (Number.isFinite(x) ? x : 0), clamp = (x, a, b) => Math.max(a, Math.min(b, x)), round = (x, k) => Math.round(x * k) / k || 0;
const three = (a) => [0, 1, 2].map((i) => num(a?.[i]));

export function tidyFit(n) {
  const move = three(n?.move).map((x) => round(clamp(x, -LIMITS.move, LIMITS.move), 1000)), turn = three(n?.turn).map((x) => round(((x + 180) % 360 + 360) % 360 - 180, 10)), size = round(clamp(num(n?.size) || 1, ...LIMITS.size), 1000), out = {};
  if (move.some(Boolean)) out.move = move; if (turn.some(Boolean)) out.turn = turn; if (size !== 1) out.size = size;
  return Object.keys(out).length ? out : null;
}
export function tidyFits(all) {
  const out = {};
  for (const who of Object.keys(all ?? {}).sort()) for (const id of Object.keys(GEAR)) { const n = canWear(who, id) && tidyFit(all[who]?.[id]); if (n) (out[who] ??= {})[id] = n; }
  return out;
}
export function fitsText(all) {
  const say = (n) => `{ ${Object.entries(n).map(([k, v]) => `${k}: ${Array.isArray(v) ? `[${v.join(', ')}]` : v}`).join(', ')} }`;
  return `// Where a character's gear sits, set by hand: written by the Character designer (games/designer.html, docs/designer.md).
// What each part means: src/chars/gear/fit.js. Not listed: it sits where pieces.js puts it.
export const FITS = {
${Object.entries(tidyFits(all)).map(([who, P]) => `  '${who}': {\n${Object.entries(P).map(([id, n]) => `    ${id}: ${say(n)},\n`).join('')}  },\n`).join('')}};
`;
}

const e = new THREE.Euler(), v = new THREE.Vector3(), q = new THREE.Quaternion();
export const turnOf = (n, mirrored = false) => { const [x, y, z] = three(n?.turn), s = mirrored ? -1 : 1; return new THREE.Quaternion().setFromEuler(e.set(x * D, s * y * D, s * z * D, 'XYZ')); };
export function setTurn(n, to, mirrored = false) { e.setFromQuaternion(to, 'XYZ'); const s = mirrored ? -1 : 1; n.turn = [e.x / D, s * e.y / D, s * e.z / D]; return n; }
export const baseOf = ({ object: o }) => ({ pos: o.position.clone(), quat: o.quaternion.clone(), scale: o.scale.clone(), mirrored: o.scale.x < 0 });
export function placePart({ object: o }, base, n) {
  const [x, y, z] = three(n?.move);
  o.position.copy(base.pos).add(v.set(base.mirrored ? -x : x, y, z).applyQuaternion(base.quat));
  o.quaternion.copy(base.quat).multiply(q.copy(turnOf(n, base.mirrored))); o.scale.copy(base.scale).multiplyScalar(num(n?.size) || 1);
}
