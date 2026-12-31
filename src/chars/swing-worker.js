// The other end of swing-far.js: a processor core that swings the cloth of whoever it is given. Each answer is where the cloth's bones are, seen from the bone each hangs on.
// It imports nothing the page has by a bare name: a worker has no import map, so it is told where three.js is.
import { makeSwing } from './swing-core.js';

const who = new Map(); let make = null;
self.onmessage = async ({ data: m }) => {
  try {
    if (m.three) { make = makeSwing(await import(m.three)); self.postMessage({ ready: true }); return; }
    if (m.copy) { who.set(m.id, make.twin(m.copy)); return; }
    if (m.leave) { who.delete(m.id); return; }
    const { swing, places } = who.get(m.id), a = m.places, t0 = performance.now(), was = swing.ticks; let i = 0;
    for (const b of places) { b.matrixWorld.fromArray(a, i); i += 16; } if (m.rest !== undefined) swing.rest(m.rest && { at: m.rest });
    swing.fit({ size: m.size, floor: m.floor }); swing.step(m.dt, { wind: m.wind }); const bones = swing.hangs();
    self.postMessage({ id: m.id, n: m.n, bones, ticks: swing.ticks - was, ms: performance.now() - t0 }, [bones.buffer]);
  } catch (e) { self.postMessage({ error: String(e?.message ?? e) }); }
};
