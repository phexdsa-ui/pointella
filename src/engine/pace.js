// Fewer pixels for a phone that is too slow (docs/engine.md, "Speed control"). stage.js uses it; a page only says when a frame counts.
//   const p = createPace()   p.step(ms) after every frame -> null, or how much of the pixels' width to keep (0.8)
//   p.step(ms, work)          work: how long the page's own code took of it. Where that is most of the frame, fewer pixels wouldn't make it faster: they stay, and with `rise` come back
//                             It also looks whether fewer pixels made it faster. If not (a graphics card busy with triangles), they come back at once and stay for a while; and at the least
//                             it tries every few seconds whether more of them cost anything (with `rise`)
//   p.step(ms, work, { low, high })   low, high: there are as few, as many pixels as there may be
//   createPace({ rise: true })   says 1.25 again after some seconds without a slow picture (loading or one heavy scene had made it coarse). When that was too
//                                much it waits twice as long before the next try
// It judges a second and a half at a time by its middle frame, so one hitch (a sound, a notification) changes nothing.
export const SLOW = 1000 / 45, QUICK = 1000 / 54, OWN = 0.7, SAME = 1.08; // a picture up to so much slower counts as no slower
export function createPace({ slow = SLOW, secs = 1.5, rise = false, wait = 3 } = {}) {
  let got = [], worked = [], sum = 0, rest = 0, good = 0, need = wait, tried = false, test = null, keep = 0, keepFor = 20, waited = 0, probe = 6; // test: the pixels were just changed, and how long a picture took before
  return { step(ms, work = 0, { low = false, high = false } = {}) {
    if (!(ms > 0) || ms > 500) { got = []; worked = []; sum = 0; return null; } // the page was away
    if (rest > 0) { rest -= ms; return null; }
    got.push(ms); worked.push(work); sum += ms; if (sum < secs * 1000) return null;
    const middle = (l) => l.sort((a, b) => a - b)[l.length >> 1], mid = middle(got), own = middle(worked) > mid * OWN; got = []; worked = []; sum = 0;
    const turn = (k, was) => { test = was; rest = 500; good = 0; return k; };
    if (work > 0) { // told how long the code takes, the page is a film or the like: see what the pixels are worth
      const t = test; test = null; keep -= secs;
      if (t?.less && mid * SAME > t.mid && !own) { keep = keepFor; keepFor = Math.min(120, keepFor * 2); return turn(1.25, null); }
      if (t && !t.less) { if (mid > t.mid * SAME && mid > slow && !own) { probe = Math.min(60, probe * 2); waited = 0; return turn(0.8, null); } waited = probe; }
      if (rise && !high && !own && mid > QUICK && (mid <= slow || low || keep > 0)) { waited += secs; if (waited >= probe) { waited = 0; return turn(1.25, { mid, less: false }); } return null; }
      if (mid > slow && !own) return low || keep > 0 ? null : turn(0.8, { mid, less: true });
    }
    if (mid > slow && !own) { if (tried) need = Math.min(60, need * 2); tried = false; good = 0; rest = 500; return 0.8; }
    if (!rise) return null; if (mid > QUICK && !own) { good = 0; return null; }
    good += secs; if (good < need) return null; good = 0; tried = true; rest = 500; return 1.25;
  } };
}
