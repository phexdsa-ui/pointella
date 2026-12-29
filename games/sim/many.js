// Many fights of one setup without pictures, to see how even it is (docs/lms/battles.md, "Many fights"). No DOM: the page and
// tools/battle-many.mjs use it.
//
//   createMany({ sides, hp, maths, ratio, late }, { fights, seed }) -> { step(ms), stop(), done, sum() }
//     the battles are the simulator's own (battle.js), each with another seed; step(ms): goes on for about so long, true when all are fought
//     sum() -> { fights, of, draws, seconds, sides: [{ wins, share, low, high, left }], word }
//       share: of the fights, 0..1; low, high: where it truly lies, 19 times out of 20 (so few fights say little); left: the part of its
//       ships it has at the end, on average; seconds: a fight's length on average; word: 'even', 'few' (too few to tell) or 'uneven'
import { createBattle } from './battle.js';

const STEP = 0.05, LONGEST = 1800;   // seconds of a fight; one that still goes on then is a draw
export function between(wins, n, z = 1.96) {   // Wilson's interval
  if (!n) return [0, 1]; const p = wins / n, k = 1 + z * z / n, mid = (p + z * z / (2 * n)) / k, off = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / k; return [Math.max(0, mid - off), Math.min(1, mid + off)];
}
export const TELL = 50;   // fewer fights than this do not say "even"

export function createMany({ sides, hp = 1, maths = 'today', ratio = 'size', late = {} }, { fights = 100, seed = 1 } = {}) {
  const own = sides.map((s) => ({ ...s, n: { ...s.n } })), wins = own.map(() => 0), left = own.map(() => 0); let k = 0, draws = 0, seconds = 0, b = null, stopped = false, winner = null;
  function end() { for (let i = 0; i < own.length; i++) left[i] += b.left(i) / Math.max(1, b.of(i)); const i = winner == null ? -1 : own.findIndex((s) => s.team === winner); if (i < 0) draws++; else wins[i]++; seconds += b.g.T; k++; b = null; }
  return {
    get done() { return stopped || k >= fights; }, stop() { stopped = true; b = null; },
    step(ms = 20) {
      const t0 = performance.now();
      while (!this.done && performance.now() - t0 < ms) {
        if (!b) { b = createBattle(own, seed + k, hp, maths, ratio, { ...late }); winner = null; }
        for (let n = 0; n < 20 && b.g.battles.length; n++) { b.step(STEP); for (const e of b.g.events.splice(0)) if (e.type === 'battleEnd') winner = e.team; }
        if (!b.g.battles.length || b.g.T > LONGEST) end();
      }
      return this.done;
    },
    sum() {
      const rows = wins.map((w, i) => { const [low, high] = between(w, k); return { wins: w, share: k ? w / k : 0, low, high, left: k ? left[i] / k : 0 }; }), fair = k ? (1 - draws / k) / own.length : 0;
      return { fights: k, of: fights, draws, seconds: k ? seconds / k : 0, sides: rows, word: rows.some((r) => r.low > fair || r.high < fair) ? 'uneven' : k < TELL ? 'few' : 'even' };
    },
  };
}
