// Plays every move on a dressed character and says where a piece goes through the body (docs/designer.md, "Check").
//   const run = createCheck({ actor, outfit })     of a character that is dressed; it poses the skeleton while it runs
//     run.pose(move, t, { settle })   the move at t seconds with the outfit on it, as a page shows it; settle: what holds the
//                                     piece clear (clear.js) is played in first, as it would have come there
//     run.depths()                    how deep the pieces are in the body in this pose: [{ id, part, deep, spot }] (spot: a place in the world,
//                                     read it before the next call)
//     run.move(move, steps)           -> [{ move, id, part, deep, at, share }] the worst of each piece in it: at (seconds),
//                                     share: in how much of the move it is through
//     await run.all({ moves, onStep, stop })   all of them, a slice of work a frame; onStep(done, of); stop() true: ends early
//   MOVE_LIST, titleOf(move), secsOf(move)    the shared moves (play.js) and Rodin's (load-more.js, await loadMore() first)
//   THROUGH                                   deeper than this counts (a character is about 10 tall); less is a touch
// In the hand: against the whole body and the ground. Worn: against the arms, and what stands by the head against the head,
// beyond what it already is when the character just stands.
import { SHOWS, showPose, clip } from '../moves/play.js';
import { MORE, morePose } from '../moves/load-more.js';
import { GEAR } from './gear.js';
import { spread, pick } from './clear.js';
import * as THREE from 'three';

export const THROUGH = 0.15, STEP = 1 / 30, RUN_UP = 2; // seconds played in before a moment is shown: which way the piece turned out of the body can hang on what came long before (disco: more than 0.6)
const POINTS = 90, SLICE = 24; // points on a worn piece; ms of work a frame
const FORE = ['L_Forearm', 'R_Forearm'], ARMS = ['L_Upperarm', 'R_Upperarm', ...FORE];
const AGAINST = { back: ['Head', ...ARMS], shoulders: ['Head', ...FORE], head: ARMS, beside: ['Head', ...ARMS] };
const partOf = (name) => (name === 'Head' ? 'head' : 'arm');
const NAMES = { walk: 'Walk', punch: 'Punch', kick: 'Kick', block: 'Block', hit: 'Get hit', fall: 'Fall' };
export const MOVE_LIST = Object.freeze([...Object.keys(SHOWS), ...Object.keys(MORE)]);
export const titleOf = (m) => NAMES[m] ?? MORE[m].title;
export const secsOf = (m) => (m in SHOWS ? SHOWS[m].secs ?? clip('walk').secs : MORE[m].secs);

export function createCheck({ actor, outfit }) {
  const clear = outfit.clear, still = {}, pts = {};
  const set = (move, t) => { const S = move in SHOWS ? showPose(move, t) : morePose(move, t); actor.apply(S.pose, { fist: S.fist }); if (outfit.grips) actor.grip('R'); outfit.tick(t); };
  const worn = () => Object.entries(outfit.worn).filter(([id]) => GEAR[id].slot !== 'hand'), hand = () => Object.keys(outfit.worn).find((id) => GEAR[id].slot === 'hand');
  const pointsOf = (id, o) => (pts[id]?.o === o ? pts[id].p : (pts[id] = { o, p: pick(spread(o, new THREE.Matrix4()).all, new THREE.Vector3(), POINTS) }).p);
  const each = (id) => (outfit.partsOf(id)), raw = (id, name) => { let most = 0; each(id).forEach((o, i) => { const d = clear.depth(o, pointsOf(`${id}${i}`, o), [name]); if (d > most) { most = d; spot.copy(clear.where.worn); } }); return most; }, spot = new THREE.Vector3();
  const R = {
    pose(move, t, { settle = false } = {}) { if (settle) for (let s = Math.max(0, t - RUN_UP); s < t - 1e-6; s += STEP) set(move, s); set(move, t); },
    // what already overlaps when nothing moves (a collar, a strap) is how the piece sits, not a fault of a move
    rest() { set('walk', 0); actor.home(); outfit.tick(0); for (const [id] of worn()) for (const n of AGAINST[GEAR[id].slot]) still[id + n] = raw(id, n); },
    depths() {
      const out = [], h = hand();
      if (h) for (const [part, deep] of Object.entries(clear.measure())) out.push({ id: h, part: part === 'limb' ? 'arm or leg' : part, deep, spot: deep > 0 ? clear.where[part] : null });
      for (const [id] of worn()) for (const n of AGAINST[GEAR[id].slot]) out.push({ id, part: partOf(n), deep: raw(id, n) - (still[id + n] ?? 0), spot: spot.clone() });
      return out;
    },
    move(move) {
      const secs = secsOf(move), n = Math.max(1, Math.ceil(secs / STEP)), by = {};
      for (let i = 0; i <= n; i++) {
        const t = Math.min(secs - 1e-4, i * STEP), now = {}; set(move, t);
        for (const d of R.depths()) if (d.deep > (now[d.id]?.deep ?? THROUGH)) now[d.id] = d;
        for (const d of Object.values(now)) { const b = by[d.id] ??= { move, id: d.id, part: d.part, deep: 0, at: 0, n: 0 }; b.n++; if (d.deep > b.deep) Object.assign(b, { part: d.part, deep: d.deep, at: t }); }
      }
      return Object.values(by).map(({ n: k, ...b }) => ({ ...b, share: k / (n + 1) }));
    },
    async all({ moves = MOVE_LIST, onStep, stop = () => false } = {}) {
      const found = []; R.rest(); let from = performance.now();
      for (let i = 0; i < moves.length; i++) {
        if (stop()) return null;
        found.push(...R.move(moves[i])); onStep?.(i + 1, moves.length);
        if (performance.now() - from > SLICE) { await new Promise((r) => setTimeout(r)); from = performance.now(); }
      }
      return found.sort((a, b) => b.deep - a.deep);
    },
  };
  return R;
}
