// The moves from Hyper3D Rodin (more.js, more.bin; docs/characters.md, "More moves"), fetched once when first wanted.
//   await loadMore()        after it poseAt, clip and createTrack (play.js) know them by their keys, like the shared moves
//   morePose(key, t)        one of them to look at, over and over on one spot: { pose, fist }
//   MORE, MORE_GROUPS       { key: { title, group, secs, loop } }, { group: the word on its tab }
import { MORE } from './more.js';
import { addClip, poseAt, clip, mixPose } from './play.js';
import { BONES } from './bones.js';
import { steadyFetch } from '../../res/steady.js';

export { MORE };
export const MORE_GROUPS = { stand: 'Stand', walk: 'Walk', dance: 'Dance', fight: 'Fight', fall: 'Fall', sport: 'Sport' };

let asked = null;
export function loadMore() {
  asked ??= (async () => {
    const r = await steadyFetch(new URL('more.bin', import.meta.url)); if (!r.ok) throw new Error(`moves: ${r.status}`);
    const b = await r.arrayBuffer();
    for (const [key, m] of Object.entries(MORE)) {
      const H = m.n * 16, Q = m.n * BONES.length * 8;
      addClip(key, { ...m, back: false, hip: new Float32Array(b.slice(m.at, m.at + H)), q: new Int16Array(b.slice(m.at + H, m.at + H + Q)) });
    }
  })();
  asked.catch(() => { asked = null; }); // no network just now: the next tap asks again
  return asked;
}

const REST = 0.9, FADE = 0.6; // a move that ends elsewhere stays there a moment, then goes back to its beginning
export function morePose(key, t) {
  const c = clip(key), last = (c.n - 1) * 4, gone = [c.hip[last], c.hip[last + 2]], far = Math.hypot(...gone) > 1.2;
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
