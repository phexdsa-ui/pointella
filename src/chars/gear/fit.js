// How far a piece of gear is off the place pieces.js gives it, on one character (docs/designer.md). The Character designer
// sets it, fits.js keeps it, and every page that dresses a character uses it (pieces.js makePiece).
//   FITS[who][piece] = { move: [x, y, z], turn: [x, y, z], size }   what is left out stays as it is
//        move   along the piece's own axes, world units (a character is about 10 tall). On the body: x to the character's
//               left, y up, z forward. In the hand: y along the handle
//        turn   degrees about the same axes, about the point it hangs by (for a thing in the hand: the fist)
//        size   a factor
//        A pair (shoulder pads) is set by its left one, the right one is the mirror of it.
//   (from fits-file.js, which needs no 3D library)
//   tidyFit(n), tidyFits(all)     only what counts, rounded and within LIMITS; null when nothing is left
//   fitsText(all)                 the file fits.js
//   baseOf(part), placePart(part, base, n)   a made part's own place, and the part moved from there
//   turnOf(n, mirrored), setTurn(n, q, mirrored)   its turn as a quaternion, and back
import * as THREE from 'three';
import { num, three } from './fits-file.js';
export { LIMITS, tidyFit, tidyArms, tidyFits, fitsText } from './fits-file.js';

const D = Math.PI / 180;
const e = new THREE.Euler(), v = new THREE.Vector3(), q = new THREE.Quaternion();
export const turnOf = (n, mirrored = false) => { const [x, y, z] = three(n?.turn), s = mirrored ? -1 : 1; return new THREE.Quaternion().setFromEuler(e.set(x * D, s * y * D, s * z * D, 'XYZ')); };
export function setTurn(n, to, mirrored = false) { e.setFromQuaternion(to, 'XYZ'); const s = mirrored ? -1 : 1; n.turn = [e.x / D, s * e.y / D, s * e.z / D]; return n; }
export const baseOf = ({ object: o }) => ({ pos: o.position.clone(), quat: o.quaternion.clone(), scale: o.scale.clone(), mirrored: o.scale.x < 0 });
export function placePart({ object: o }, base, n) {
  const [x, y, z] = three(n?.move);
  o.position.copy(base.pos).add(v.set(base.mirrored ? -x : x, y, z).applyQuaternion(base.quat));
  o.quaternion.copy(base.quat).multiply(q.copy(turnOf(n, base.mirrored))); o.scale.copy(base.scale).multiplyScalar(num(n?.size) || 1);
}
