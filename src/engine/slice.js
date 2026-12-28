// Long work cut into pieces, so the picture keeps moving while something arrives (docs/engine.md, "Loading while it runs").
// The work is a generator that says `yield` wherever it may be left for a moment:
//   function* count(n) { let s = 0; for (let i = 0; i < n; i++) { s += i; if (!(i & 255)) yield; } return s; }
//   inOne(count(1e6))                 all at once, as a plain function would
//   await inSlices(count(1e6), 5)     about 5 ms of it a frame, the page draws in between
//   const run = createSlices(5); await run(one()); await run(two())      several works one after the other out of the same 5 ms a frame
//     note  { longest, all }          is told how long the longest piece took and all of them together, in ms (tests)
// Where a frame takes long anyway (a slow phone, a computer without a graphics card) a piece is a third of its time, or it would never end.
import { breath } from './loader.js';

export function inOne(work) { let r; do r = work.next(); while (!r.done); return r.value; }

export function createSlices(ms = 5, note = null) {
  let some = ms, from = -1e9; // how long a piece may be, and since when this one runs
  return async (work) => {
    for (;;) {
      const t0 = performance.now(); if (t0 - from > some * 4) from = t0; // something else was waited for meanwhile
      let r, t; do { r = work.next(); t = performance.now(); } while (!r.done && t - from < some);
      if (note) { note.longest = Math.max(note.longest ?? 0, t - t0); note.all = (note.all ?? 0) + t - t0; }
      if (r.done) return r.value;
      await breath(); from = performance.now(); some = Math.max(ms, (from - t) / 3);
    }
  };
}
export const inSlices = (work, ms, note) => createSlices(ms, note)(work);
