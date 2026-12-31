// What a picture costs, and what each detail of it costs (docs/engine.md, "What a page costs"): a picture is timed until the graphics
// card has really finished it, then again without one detail, and the difference is that detail.
//
//   const C = createCosts(three, (i) => draw the i-th picture)
//     C.row(n) -> { whole, cpu }       the middle one of n pictures, in ms: all of it, and the processor's share
//     C.without(off, n) -> ms          what `off` switches off costs; off() returns what switches it on again
//     C.time(object, 'method', name)   how long the processor is in it: C.spent[name], ms since C.clear()
//     hide(...objects)                 an `off` that takes things out of the picture, whatever else sets their .visible
// Milliseconds are only true on the device itself: a computer without a graphics card says nothing about a phone.
const middle = (l) => [...l].sort((a, b) => a - b)[l.length >> 1];
export const hide = (...objects) => () => { const was = []; for (const o of objects) o.traverse((x) => { was.push([x, x.layers.mask]); x.layers.mask = 0; }); return () => was.forEach(([x, m]) => { x.layers.mask = m; }); };

export function createCosts(three, draw) {
  const gl = three.getContext(), pixel = new Uint8Array(4), spent = {};
  const once = (i) => { const t0 = performance.now(); draw(i); const cpu = performance.now() - t0; three.setRenderTarget(null); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel); return [performance.now() - t0, cpu]; }; // to read one pixel is to wait for the card
  const C = {
    spent, clear() { for (const k in spent) delete spent[k]; },
    row(n = 9) { const l = Array.from({ length: n }, (_, i) => once(i)); return { whole: middle(l.map((x) => x[0])), cpu: middle(l.map((x) => x[1])) }; },
    without(off, n = 9) { const before = C.row(n).whole, on = off(); let less; try { once(0); less = C.row(n).whole; } finally { on(); } once(0); return Math.max(0, before - less); },
    time(o, k, name) { const was = o[k]; o[k] = function timed(...a) { const t0 = performance.now(); try { return was.apply(this, a); } finally { spent[name] = (spent[name] ?? 0) + performance.now() - t0; } }; return () => { o[k] = was; }; },
  };
  return C;
}
