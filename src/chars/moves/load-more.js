// The moves from Hyper3D Rodin (more.js, more.bin; docs/characters.md, "More moves") and those made from words with Kimodo (made.js,
// made.bin; "Moves made from words"), fetched once when first wanted.
//   await loadMore()        after it poseAt, clip and createTrack (play.js) know them by their keys, like the shared moves
//   morePose(key, t)        one of them to look at, over and over on one spot: { pose, fist }
//   walkUp(t), WALK_UP      the path once, so that it ends facing ahead; its last pose stays
//   MORE, MORE_GROUPS       { key: { title, group, secs, loop } }, { group: the word on its tab }
import * as THREE from 'three';
import { MORE as RODIN } from './more.js';
import { MADE } from './made.js';
import { addClip, poseAt, clip, mixPose } from './play.js';
import { BONES } from './bones.js';
import { steadyFetch } from '../../res/steady.js';

export { MADE };
export const MORE = Object.freeze({ ...RODIN, ...MADE });
export const MORE_GROUPS = { stand: 'Stand', walk: 'Walk', dance: 'Dance', fight: 'Fight', fall: 'Fall', sport: 'Sport' };

let asked = null;
export function loadMore() {
  asked ??= (async () => {
    const read = async (url, list) => {
      const r = await steadyFetch(url); if (!r.ok) throw new Error(`moves: ${r.status}`);
      const b = await r.arrayBuffer();
      return () => { for (const [key, m] of Object.entries(list)) {
        const H = m.n * 16, Q = m.n * BONES.length * 8;
        addClip(key, { ...m, back: false, hip: new Float32Array(b.slice(m.at, m.at + H)), q: new Int16Array(b.slice(m.at + H, m.at + H + Q)) });
      } };
    };
    for (const add of await Promise.all([read(new URL('more.bin', import.meta.url), RODIN), read(new URL('made.bin', import.meta.url), MADE)])) add(); // all or none
  })();
  asked.catch(() => { asked = null; }); // no network just now: the next tap asks again
  return asked;
}

const REST = 0.9, FADE = 0.6; // a move that ends elsewhere stays there a moment, then goes back to its beginning
// A path goes on for ever: each round begins where the last one ended, facing the way it faced. On the spot; gone: where it would be
const UP = new THREE.Vector3(0, 1, 0), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = new THREE.Vector3();
function pathPose(c, key, t, first = 0) {
  const last = (c.n - 1) * 4, end = [c.hip[last], c.hip[last + 2]], round = c.secs + FADE, n = first < 0 ? first : Math.max(0, Math.floor(t / round)), s = first < 0 ? Math.min(t, c.secs) : t - n * round;
  const from = (i) => { let x = 0, z = 0; for (let k = 0; k < i; k++) { va.set(end[0], 0, end[1]).applyAxisAngle(UP, k * c.turn); x += va.x; z += va.z; } return [x, z]; };
  const at = (s, i) => { const p = poseAt(key, s), o = from(i); va.set(p.hip[0], 0, p.hip[2]).applyAxisAngle(UP, i * c.turn); p.gone = [o[0] + va.x, o[1] + va.z]; p.hip[0] = p.hip[2] = 0;
    qa.setFromAxisAngle(UP, i * c.turn); for (let b = 0; b < p.q.length; b += 4) qb.fromArray(p.q, b).premultiply(qa).toArray(p.q, b); return p; };
  if (s <= c.secs) return { pose: at(s, n), fist: 0.25 };
  const k = (s - c.secs) / FADE, a = at(c.secs, n), b = at(0, n + 1), e = k * k * (3 - 2 * k); return { pose: { ...mixPose(a, b, e), gone: a.gone }, fist: 0.25 };
}
// The path once, begun so that it ends facing ahead (+z): someone comes up to you and stops. Its last pose stays
// Without the long standing at both ends: from just before her first step to a moment after the last
const UP_FROM = 2.4, UP_TO = 11.5;
export const WALK_UP = UP_TO - UP_FROM; // s
export const walkUp = (t) => pathPose(clip('path'), 'path', UP_FROM + Math.min(WALK_UP, Math.max(0, t)), -1);
export function morePose(key, t) {
  if (clip(key).path) return pathPose(clip(key), key, t);
  const c = clip(key), last = (c.n - 1) * 4, gone = [c.hip[last] - c.hip[0], c.hip[last + 2] - c.hip[2]], far = Math.hypot(...gone) > 1.2;
  const at = (s) => {
    const p = poseAt(key, s), k = s / c.secs;
    if (c.loop || far) { p.gone = [gone[0] * k, gone[1] * k]; p.hip[0] -= p.gone[0]; p.hip[2] -= p.gone[1]; } // on the spot, else it leaves the picture
    return p;
  };
  if (c.loop) { // the ground goes on under it round after round
    const pose = at(t % c.secs), n = Math.floor(t / c.secs); pose.gone = pose.gone.map((x, i) => x + n * gone[i]);
    return { pose, fist: c.group === 'fight' ? 1 : 0.25 };
  }
  const round = c.secs + REST + FADE, s = t % round, k = Math.max(0, (s - c.secs - REST) / FADE);
  return { pose: mixPose(at(Math.min(s, c.secs)), at(0), k * k * (3 - 2 * k)), fist: c.group === 'fight' ? 1 : 0.25 };
}
