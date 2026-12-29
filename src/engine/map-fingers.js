// What fingers and a mouse mean over a world seen like a map (docs/engine.md, "Moving over a map"). It only tells; the camera is the page's.
// One finger moves it; two zoom to the spot between them, turned they turn it, both up or down tilt it. With a mouse: the wheel zooms to the
// pointer, the right button or Shift turns and tilts. The 3D fights (games/lms/fight-page.js) and createMapView (map-view.js) use it.
//
//   const fingers = mapFingers(canvas, to)     to: what to do, each may be left out
//     to.ready()              false: nothing there to move yet
//     to.hold(n)              so many fingers are on it now (0: let go)
//     to.grab(x, y)           a new grip there: a finger came or went, or two hold it between them
//     to.pan(from, by)        moved by px { x, y } from { x, y }
//     to.zoom(k, x, y)        k times the distance, the spot x, y stays
//     to.twist(a, x, y)       turned by a rad round x, y           to.tilt(dy)   both fingers up or down, px
//     to.orbit(dx, dy)        one finger turns and tilts: the right button, Shift, or whenever to.turns() says so
//     to.steady()             true: two fingers do not move it (it follows something)      to.level()   true: it cannot tilt
//     to.glide(v)             let go while moving, px a ms { x, y }
//     to.tap(x, y)            a short tap; the second of two comes as to.twice(x, y) instead
//   fingers.held   how many are on it      fingers.drop()   forgets them: the view was left      fingers.free()   no longer listens
const SLACK = 9, TAP_MS = 350, TWIST = 0.16;   // px a finger may tremble; ms of a tap; rad before two fingers turn it
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function mapFingers(canvas, to) {
  const off = new AbortController(), opts = { signal: off.signal }, pts = new Map(), tell = (what, ...a) => to[what]?.(...a), ready = () => to.ready?.() ?? true;
  let pinch = null, tap = null, tapped = null, fling = null;
  const spot = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const two = () => { const [a, b] = [...pts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x) }; };
  const begin = () => { const n = two(); tell('grab', n.x, n.y); return { ...n, from: n, does: null, turns: false, starts: [...pts.values()].map((q) => ({ ...q })) }; };
  function pinched() {   // settled by their first px: both the same way up or down is a tilt, all else holds the picture
    const n = two(), p = pinch, [a, b] = [...pts.values()].map((q, i) => ({ x: q.x - p.starts[i].x, y: q.y - p.starts[i].y })), la = Math.hypot(a.x, a.y), lb = Math.hypot(b.x, b.y);
    if (!p.does) {
      if (Math.max(la, lb) < SLACK) return;
      const both = a.y * b.y > 0 && Math.min(Math.abs(a.y), Math.abs(b.y)) > 3; if (!both && Math.min(la, lb) < 3 && Math.max(la, lb) < SLACK * 2) return;   // the other one has not moved yet
      p.does = both && !to.level?.() && Math.abs(n.d - p.from.d) < Math.abs(n.y - p.from.y) * 0.6 && Math.abs(n.x - p.from.x) < Math.abs(n.y - p.from.y) ? 'tilt' : 'hold';
    }
    if (p.does === 'tilt') tell('tilt', n.y - p.y);
    else {
      if (!to.steady?.()) tell('pan', p, { x: n.x - p.x, y: n.y - p.y });
      if (n.d > 8 && p.d > 8) tell('zoom', p.d / n.d, n.x, n.y);
      if (p.turns) tell('twist', wrap(n.a - p.a), n.x, n.y); else if (Math.abs(wrap(n.a - p.from.a)) > TWIST) p.turns = true;   // a pinch is never quite straight: it turns only when you mean it
    }
    Object.assign(p, n);
  }
  canvas.addEventListener('pointerdown', (e) => {
    try { canvas.setPointerCapture(e.pointerId); } catch { /* a made-up touch */ }
    const p = spot(e); pts.set(e.pointerId, p); tell('hold', pts.size); fling = null;
    tap = pts.size === 1 ? { ...p, at: e.timeStamp, turns: e.button === 2 || e.shiftKey } : null; pinch = pts.size === 2 ? begin() : null; if (tap) tell('grab', p.x, p.y);
  }, opts);
  canvas.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p || !ready()) return; const q = spot(e);
    if (tap && !tap.far) { if (Math.hypot(q.x - tap.x, q.y - tap.y) < SLACK) return; tap.far = true; }   // a finger that taps is never quite still
    const was = { ...p }, by = { x: q.x - p.x, y: q.y - p.y }; Object.assign(p, q);
    if (pts.size === 2 && pinch) { pinched(); return; } if (pts.size !== 1) return;
    if (tap?.turns || to.turns?.()) { tell('orbit', by.x, by.y); return; }
    tell('pan', was, by);
    const ms = Math.max(1, e.timeStamp - (fling?.at ?? e.timeStamp - 16)), k = Math.min(1, ms / 60), v = fling ?? { x: 0, y: 0 }; fling = { x: v.x + (by.x / ms - v.x) * k, y: v.y + (by.y / ms - v.y) * k, at: e.timeStamp };
  }, opts);
  const up = (e) => {
    if (!pts.delete(e.pointerId)) return; tell('hold', pts.size); pinch = pts.size === 2 ? begin() : null; const t = tap, f = fling; fling = null; if (!pts.size) tap = null;
    if (!ready()) return;
    if (!pts.size && f && e.timeStamp - f.at < 60 && Math.hypot(f.x, f.y) > 0.25) tell('glide', { x: f.x, y: f.y });   // let go while moving: it goes on a little
    if (pts.size === 1) { const [q] = pts.values(); tell('grab', q.x, q.y); }
    if (e.type !== 'pointerup' || !t || t.far || t.turns || pts.size || e.timeStamp - t.at > TAP_MS) return;
    const again = tapped && e.timeStamp - tapped.at < TAP_MS && Math.hypot(t.x - tapped.x, t.y - tapped.y) < 40; tapped = again ? null : { ...t, at: e.timeStamp };
    tell(again ? 'twice' : 'tap', t.x, t.y);
  };
  for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, up, opts);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault(), opts);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (!ready()) return; const p = spot(e); tell('wheel'); tell('zoom', Math.exp(e.deltaY * 0.0012), p.x, p.y); }, { ...opts, passive: false });
  const fingers = { get held() { return pts.size; }, drop() { pts.clear(); pinch = tap = fling = null; }, free() { off.abort(); fingers.drop(); } };
  return fingers;
}
