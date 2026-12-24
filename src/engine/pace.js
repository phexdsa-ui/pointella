// Fewer pixels for a phone that is too slow (docs/engine.md, "Speed control"). stage.js uses it; a page only says when a frame counts.
//   const p = createPace()   p.step(ms) after every frame -> null, or how much of the pixels' width to keep (0.8)
// It judges a second and a half at a time by its middle frame, so one hitch (a sound, a notification) changes nothing.
export const SLOW = 1000 / 45;
export function createPace({ slow = SLOW, secs = 1.5 } = {}) {
  let got = [], sum = 0, rest = 0;
  return { step(ms) {
    if (!(ms > 0) || ms > 500) { got = []; sum = 0; return null; } // the page was away
    if (rest > 0) { rest -= ms; return null; }
    got.push(ms); sum += ms; if (sum < secs * 1000) return null;
    const mid = got.sort((a, b) => a - b)[got.length >> 1]; got = []; sum = 0;
    if (mid <= slow) return null; rest = 500; return 0.8;
  } };
}
