// Long work cut into pieces, so the picture keeps moving while something arrives (docs/engine.md, "Loading while it runs").
// The work is a generator that says `yield` wherever it may be left for a moment:
//   function* count(n) { let s = 0; for (let i = 0; i < n; i++) { s += i; if (!(i & 255)) yield; } return s; }
//   inOne(count(1e6))                 all at once, as a plain function would
//   await inSlices(count(1e6), 5)     about 5 ms of it a frame, the page draws in between;
//                                      where a frame takes long anyway, up to a quarter of its time, or it would never end
//     note  { longest, all }          is told how long the longest piece took and all of them together, in ms (tests)
import { breath } from './loader.js';

export function inOne(work) { let r; do r = work.next(); while (!r.done); return r.value; }

export async function inSlices(work, ms = 5, note = null) {
  let some = ms;
  for (;;) {
    const t0 = performance.now(); let r, t; do { r = work.next(); t = performance.now() - t0; } while (!r.done && t < some);
    if (note) { note.longest = Math.max(note.longest ?? 0, t); note.all = (note.all ?? 0) + t; }
    if (r.done) return r.value;
    const left = performance.now(); await breath(); some = Math.max(ms, Math.min(40, (performance.now() - left) / 4));
  }
}
