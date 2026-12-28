// A thing to look at from all sides (docs/engine.md, "Looking at one thing"): one finger turns it, two zoom, the wheel too.
//
//   const orbit = createOrbit(canvas, { yaw, pitch, nearest, farthest, low, high })   nearest, farthest: how far the zoom goes, 1 is the whole thing;
//                                     low, high: how far it tilts (rad); `canvas` can be a list, where a page shows one of several
//     orbit.spin(dt)                  it turns by itself (not while a finger holds it), seconds
//     orbit.place(cam, size, { room, least })   the camera round the middle: `size` long at most, whole in the picture whatever its
//                                     shape, `room` times as far off (1.3), never nearer than `least`; returns how far off it is
//     clearNear(cam, round)           (its own export) after the camera is placed: all there is lies within `round` of 0, 0, 0, so nothing nearer
//                                     needs to be drawn. Seen from far away, surfaces close together stop flickering through each other
//     orbit.onSlide = (dx, dy) => …   two fingers move together (the right mouse button too): px since the last call; the page moves the picture
//     orbit.onZoom = (k, x, y) => …   it zoomed: k times as far off now, the fingers' middle (or the mouse) at x, y on the page; a page can keep
//                                     what is under the fingers there
//     orbit.nearest                   how near the zoom goes, read or set
//     orbit.yaw, .pitch, .zoom        read or set (rad, rad, times the distance)
//     orbit.held                      a finger is on it
//     orbit.free()                    no longer listens
export const TILT = 1.2; // rad: never quite over the top

// The graphics card tells near from far in steps that grow with (distance x distance) / near: at 0.1, seen from 200 away, things less than
// 0.03 apart take turns in front.
export function clearNear(cam, round, least = 0.1) {
  const near = Math.max(least, (cam.position.length() - round) * 0.95);
  if (Math.abs(near - cam.near) > cam.near * 0.01) { cam.near = near; cam.updateProjectionMatrix(); }
}

export function createOrbit(canvas, { yaw = 0.6, pitch = 0.3, zoom = 1, nearest = 0.4, farthest = 3, low = -TILT, high = TILT, speed = 0.3 } = {}) {
  const fingers = new Map(), off = new AbortController(), opts = { signal: off.signal };
  let drag = null, pinch = 0, mid = null, right = false; // mid: between the two fingers
  const apart = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  const middle = () => { const [a, b] = [...fingers.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; }, two = () => { pinch = fingers.size === 2 ? apart() : 0; mid = pinch ? middle() : null; };
  const slide = (from, to) => orbit.onSlide?.(to.x - from.x, to.y - from.y);
  const nearer = (by, x, y) => { const was = zoom; orbit.zoom *= by; if (zoom !== was) orbit.onZoom?.(zoom / was, x, y); };
  const orbit = {
    yaw, pitch, nearest, onSlide: null, onZoom: null,
    get zoom() { return zoom; }, set zoom(k) { zoom = Math.max(orbit.nearest, Math.min(farthest, k)); },
    get held() { return fingers.size > 0; },
    spin(dt) { if (!fingers.size) orbit.yaw += dt * speed; },
    place(cam, size, { room = 1.3, least = 0 } = {}) {
      const fit = Math.tan(cam.fov * Math.PI / 360) * Math.min(1, cam.aspect); // the narrower of the two view angles
      const r = Math.max(least, size / 2 / fit * room * zoom), c = Math.cos(orbit.pitch);
      cam.position.set(Math.sin(orbit.yaw) * c * r, Math.sin(orbit.pitch) * r, Math.cos(orbit.yaw) * c * r); cam.lookAt(0, 0, 0);
      return r;
    },
    free() { off.abort(); fingers.clear(); drag = null; pinch = 0; },
  };
  for (const el of [canvas].flat()) listen(el);
  return orbit;
  function listen(el) {
    el.addEventListener('pointerdown', (e) => {
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); try { el.setPointerCapture(e.pointerId); } catch { /* a made-up pointer (tests) */ }
      drag = fingers.size === 1 ? { x: e.clientX, y: e.clientY } : null; right = e.button === 2; two();
    }, opts);
    el.addEventListener('pointermove', (e) => {
      if (!fingers.has(e.pointerId)) return;
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch) { const now = apart(), at = middle(); if (now > 0) { nearer(pinch / now, at.x, at.y); pinch = now; } slide(mid, at); mid = at; return; }
      if (!drag) return; if (right) { slide(drag, { x: e.clientX, y: e.clientY }); drag = { x: e.clientX, y: e.clientY }; return; }
      orbit.yaw -= (e.clientX - drag.x) * 0.01; orbit.pitch = Math.max(low, Math.min(high, orbit.pitch + (e.clientY - drag.y) * 0.006)); drag = { x: e.clientX, y: e.clientY };
    }, opts);
    for (const end of ['pointerup', 'pointercancel']) el.addEventListener(end, (e) => {
      fingers.delete(e.pointerId); right = false; two();
      const [left] = fingers.values(); drag = fingers.size === 1 ? { ...left } : null; // one finger stays: it turns on from where it is
    }, opts);
    el.addEventListener('contextmenu', (e) => { if (orbit.onSlide) e.preventDefault(); }, opts);
    el.addEventListener('wheel', (e) => { nearer(1 + Math.sign(e.deltaY) * 0.1, e.clientX, e.clientY); e.preventDefault(); }, { ...opts, passive: false });
  }
}
