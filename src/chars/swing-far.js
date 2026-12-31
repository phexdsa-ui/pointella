// Cloth on processor cores of its own (docs/engine.md, "Cloth on another core"; Phex: "the rebuild for multi core usage would be nice"). The page poses the body and
// says where its bones are; the cloth (swing-core.js) is worked out meanwhile on another core and drawn with the next picture. It is one picture late against
// the legs, but moves with the bone it hangs on.
//   const far = createFar()          starts them; they load three.js once more, so call it while the page loads anyway
//     .ready                         true when they work. Until then, and for good when they fail, everything stays as it was: the page swings the cloth
//     .take(swing)                   from now on .step, .rest and .fit of this swing (createSwing) go there. False when it can't be: a hand holds it (grip), a side is thrown back (sweep)
//     .leave(swing)  .leaveAll()     back here: it hangs anew at the next step
//     .cores  .ms                    how many, and how long one of them worked on a picture lately
//     .dispose()
//   swing.away  true while it is there. rest(kept) puts kept.bones in place at once; without them the cloth stays as it is until the answer comes
// Only for what plays: a film drawn picture by picture, and a test that looks right after a step, keep it on the page.
export const MOST_CORES = 3;
const LOST = 1000, PICTURES = 90; // no answer for so long (ms) and so many pictures: that core is given up

// one for every dressed character, but the page, the graphics driver and the phone want some too
export const coresFor = (all = globalThis.navigator?.hardwareConcurrency ?? 2) => (all < 2 ? 0 : Math.max(1, Math.min(MOST_CORES, all - 2)));

function threeUrl() {
  try { return import.meta.resolve('three'); } catch { /* an older browser */ }
  for (const s of document.querySelectorAll('script[type=importmap]')) { const u = JSON.parse(s.textContent).imports?.three; if (u) return new URL(u, document.baseURI).href; } throw new Error('no three.js');
}

export function createFar({ cores = coresFor(), worker = () => new Worker(new URL('./swing-worker.js', import.meta.url), { type: 'module' }) } = {}) {
  const all = new Map(), byId = new Map(); let hands = [], up = 0, next = 0, over = false, spent = 0;
  const F = {
    get ready() { return !over && hands.length > 0 && up === hands.length; }, get cores() { return hands.length; }, get ms() { return spent; }, get failed() { return over; },
    take(swing) {
      if (!F.ready) return false; if (all.has(swing)) return true; const copy = swing.copy(); if (!copy) return false;
      const id = ++next, w = hands[id % hands.length], own = { step: swing.step, rest: swing.rest, fit: swing.fit, ticks: Object.getOwnPropertyDescriptor(swing, 'ticks') }, bones = bonesOf(swing, copy);
      let n = 0, got = 0, owed = 0, since = 0, waits = 0, first = 0, news = null, ticks = swing.ticks, kept, size = copy.big, floor = copy.floor, last = swing.hangs();
      w.postMessage({ id, copy });
      byId.set(id, (m) => { got = m.n; ticks += m.ticks; spent += (m.ms - spent) * 0.1; if (m.n >= first) news = m.bones; }); // an answer from before a cut is of no use
      Object.defineProperty(swing, 'ticks', { get: () => ticks, configurable: true, enumerable: true }); swing.away = true;
      swing.fit = (to) => { size = to.size ?? size; floor = to.floor === undefined ? floor : to.floor; };
      swing.rest = (k = null) => { kept = k ? k.at.slice() : null; first = n + 1; owed = 0; news = k?.bones ?? null; }; // it hangs there in the same picture
      swing.step = (dt, { wind = [0, 0, 0] } = {}) => {
        if (news) last = news; news = null; swing.hang(last); owed = Math.min(0.1, owed + dt);
        if (got < n && kept === undefined) { if (++waits > PICTURES && performance.now() - since > LOST) fail('no answer'); return; } // still at it: the time is made up with the next
        const places = new Float64Array(bones.length * 16); bones.forEach((b, i) => places.set(b.matrixWorld.elements, i * 16));
        if (got === n) since = performance.now(); waits = 0; const m = { id, n: ++n, places, dt: owed, wind: [...wind], size, floor }; if (kept !== undefined) m.rest = kept; w.postMessage(m, [places.buffer]); kept = undefined; owed = 0;
      };
      all.set(swing, () => { Object.assign(swing, { step: own.step, rest: own.rest, fit: own.fit, away: false }); Object.defineProperty(swing, 'ticks', own.ticks); byId.delete(id); if (!over) w.postMessage({ id, leave: true }); swing.fit({ size, floor }); swing.rest(kept === undefined ? null : kept && { at: kept }); });
      return true;
    },
    leave(swing) { all.get(swing)?.(); all.delete(swing); }, leaveAll() { for (const s of [...all.keys()]) F.leave(s); },
    dispose() { over = true; F.leaveAll(); for (const w of hands) w.terminate(); hands = []; },
  };
  const fail = (why) => { if (over) return; console.warn('cloth stays on the page:', why); F.dispose(); };
  try {
    const three = cores > 0 && threeUrl();
    for (let i = 0; i < cores; i++) { const w = worker(); hands.push(w); w.onerror = (e) => { e.preventDefault?.(); fail(e.message || 'the worker does not load'); }; w.onmessageerror = () => fail('a message was lost'); w.onmessage = ({ data: m }) => { if (m.error) fail(m.error); else if (m.ready) up++; else byId.get(m.id)?.(m); }; w.postMessage({ three }); }
  } catch (e) { fail(e.message); }
  return F;
}

// the bones the other side wants the places of, in its order (twin in swing-core.js)
function bonesOf(swing, copy) { const by = new Map(swing.bones.map((b) => [b.name, b])), names = [...new Set([...copy.bones.map(([n]) => n), ...copy.stops.map((s) => s.on)])]; return names.map((n) => by.get(n)); }
