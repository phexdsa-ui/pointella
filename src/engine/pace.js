// Fewer pixels for a phone that is too slow (docs/engine.md, "Speed control"). stage.js uses it; a page only says when a frame counts.
//   const p = createPace()   p.step(ms) after every frame -> null, or how much of the pixels' width to keep (0.8)
//   createPace({ rise: true })   says 1.25 again after some seconds without a slow picture (loading or one heavy scene had made it coarse). When that was too
//                                much it waits twice as long before the next try
// It judges a second and a half at a time by its middle frame, so one hitch (a sound, a notification) changes nothing.
export const SLOW = 1000 / 45, QUICK = 1000 / 54;
export function createPace({ slow = SLOW, secs = 1.5, rise = false, wait = 3 } = {}) {
  let got = [], sum = 0, rest = 0, good = 0, need = wait, tried = false;
  return { step(ms) {
    if (!(ms > 0) || ms > 500) { got = []; sum = 0; return null; } // the page was away
    if (rest > 0) { rest -= ms; return null; }
    got.push(ms); sum += ms; if (sum < secs * 1000) return null;
    const mid = got.sort((a, b) => a - b)[got.length >> 1]; got = []; sum = 0;
    if (mid > slow) { if (tried) need = Math.min(60, need * 2); tried = false; good = 0; rest = 500; return 0.8; }
    if (!rise) return null; if (mid > QUICK) { good = 0; return null; }
    good += secs; if (good < need) return null; good = 0; tried = true; rest = 500; return 1.25;
  } };
}
