// Fewer pixels for a phone that is too slow (docs/engine.md, "Speed control"). stage.js uses it; a page only says when a frame counts.
//   const p = createPace()   p.step(ms) after every frame -> null, or how much of the pixels' width to keep (0.8)
//   p.step(ms, work)          work: how long the page's own code took of it. Where that is most of the frame, fewer pixels wouldn't make it faster: they stay, and with `rise` come back
//   createPace({ rise: true })   says 1.25 again after some seconds without a slow picture (loading or one heavy scene had made it coarse). When that was too
//                                much it waits twice as long before the next try
// It judges a second and a half at a time by its middle frame, so one hitch (a sound, a notification) changes nothing.
export const SLOW = 1000 / 45, QUICK = 1000 / 54, OWN = 0.7;
export function createPace({ slow = SLOW, secs = 1.5, rise = false, wait = 3 } = {}) {
  let got = [], worked = [], sum = 0, rest = 0, good = 0, need = wait, tried = false;
  return { step(ms, work = 0) {
    if (!(ms > 0) || ms > 500) { got = []; worked = []; sum = 0; return null; } // the page was away
    if (rest > 0) { rest -= ms; return null; }
    got.push(ms); worked.push(work); sum += ms; if (sum < secs * 1000) return null;
    const middle = (l) => l.sort((a, b) => a - b)[l.length >> 1], mid = middle(got), own = middle(worked) > mid * OWN; got = []; worked = []; sum = 0;
    if (mid > slow && !own) { if (tried) need = Math.min(60, need * 2); tried = false; good = 0; rest = 500; return 0.8; }
    if (!rise) return null; if (mid > QUICK && !own) { good = 0; return null; }
    good += secs; if (good < need) return null; good = 0; tried = true; rest = 500; return 1.25;
  } };
}
