// A flat world to look at from above and from the side, moved like a map (docs/engine.md, "Moving over a map"). The same fingers as in Last Man
// Standing's 3D fights (games/lms/fight-page.js): one moves it, two zoom to the spot between them, turned they turn it, both up or down
// tilt it; two taps fly to that spot. With a mouse: the wheel zooms to the pointer, the right button or Shift turns and tilts.
//
//   const view = createMapView(canvas, { yaw, pitch, nearest, farthest, low, high, reach })   nearest, farthest: how far the zoom goes, 1 is the
//                                     whole thing; low, high: how far it tilts (rad), above 0; reach: how far from the middle you can go
//     view.place(cam, size, { room, dt })   every frame: the camera round the spot looked at. That spot stays at 0,0,0: the page puts its
//                                     world at minus view.seen. `size` long at most is whole in the picture at zoom 1; dt: seconds
//     view.go(x, z, zoom)             flies there; without a zoom it stays as near as it is
//     view.whole({ yaw, pitch })      flies to all of it
//     view.ground(x, y)               the spot of the world's floor under x, y of the canvas, or null: the sky
//     view.seen                       the spot looked at now
//     view.yaw, .pitch, .zoom         read or set (rad, rad, times the distance)
//     view.held                       a finger is on it
//     view.free()                     no longer listens
import * as THREE from 'three';

const SLACK = 9, TAP_MS = 350, TWIST = 0.16, GLIDE = 130;   // px a finger may tremble; ms of a tap; rad before two fingers turn it; ms a throw goes on
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function createMapView(canvas, { yaw = 0.35, pitch = 0.8, nearest = 0.05, farthest = 1.6, low = 0.12, high = 1.52, reach = 10 } = {}) {
  const off = new AbortController(), opts = { signal: off.signal }, pts = new Map(), seen = new THREE.Vector3(), ray = new THREE.Raycaster(), FLOOR = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), at = new THREE.Vector2();
  let cam = null, box = { size: 1, room: 1 }, zoom = 1, fly = null, glide = null, pinch = null, tap = null, tapped = null, fling = null;
  const keep = () => { const l = Math.hypot(seen.x, seen.z); if (l > reach) seen.multiplyScalar(reach / l); seen.y = 0; };
  const far = () => { const fit = Math.tan(cam.fov * Math.PI / 360) * Math.min(1, cam.aspect); return box.size / 2 / fit * box.room * zoom; };
  const spot = (e) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  function stand() { const r = far(), c = Math.cos(view.pitch); cam.position.set(Math.sin(view.yaw) * c * r, Math.sin(view.pitch) * r, Math.cos(view.yaw) * c * r); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); }
  const stop = () => { fly = null; glide = null; };
  function ground(x, y) { if (!cam) return null; ray.setFromCamera(at.set(x / canvas.clientWidth * 2 - 1, 1 - y / canvas.clientHeight * 2), cam); const p = ray.ray.intersectPlane(FLOOR, new THREE.Vector3()); return p && p.add(seen); }

  // what the fingers do. Each leaves the camera standing right: more of the same touch may follow before the next frame
  function pan(from, to) {   // the floor stays under the finger; near the horizon, where that would be a leap, it goes by the middle's measure
    const px = 2 * cam.position.length() * Math.tan(cam.fov * Math.PI / 360) / canvas.clientHeight, dx = to.x - from.x, dy = to.y - from.y, a = ground(from.x, from.y), b = ground(to.x, to.y), most = Math.hypot(dx, dy) * px * 5;
    if (a && b && a.distanceTo(b) <= most) seen.add(a).sub(b); else { const c = Math.cos(view.yaw), s = Math.sin(view.yaw), v = dy * px / Math.max(0.35, Math.sin(view.pitch)); seen.x -= c * dx * px + s * v; seen.z -= -s * dx * px + c * v; } keep();
  }
  function nearer(k, x, y) { const p = ground(x, y), was = zoom; view.zoom = zoom * k; if (p && Math.hypot(p.x, p.z) < reach * 1.6) { seen.sub(p).multiplyScalar(zoom / was).add(p); keep(); } stand(); }
  function twist(a, x, y) { const p = ground(x, y); view.yaw += a; if (p && Math.hypot(p.x, p.z) < reach * 1.6) { const c = Math.cos(a), s = Math.sin(a), ox = seen.x - p.x, oz = seen.z - p.z; seen.x = p.x + ox * c + oz * s; seen.z = p.z + oz * c - ox * s; keep(); } stand(); }
  function tilt(dy) { view.pitch = clamp(view.pitch + dy * 0.005, low, high); stand(); }
  const two = () => { const [a, b] = [...pts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x) }; };
  const begin = () => { const n = two(); return { ...n, from: n, does: null, turns: false, starts: [...pts.values()].map((q) => ({ ...q })) }; };
  function pinched() {   // settled by their first px: both the same way up or down is a tilt, all else holds the picture
    const n = two(), p = pinch, [a, b] = [...pts.values()].map((q, i) => ({ x: q.x - p.starts[i].x, y: q.y - p.starts[i].y })), la = Math.hypot(a.x, a.y), lb = Math.hypot(b.x, b.y);
    if (!p.does) {
      if (Math.max(la, lb) < SLACK) return; const both = a.y * b.y > 0 && Math.min(Math.abs(a.y), Math.abs(b.y)) > 3; if (!both && Math.min(la, lb) < 3 && Math.max(la, lb) < SLACK * 2) return;   // the other one has not moved yet
      p.does = both && Math.abs(n.d - p.from.d) < Math.abs(n.y - p.from.y) * 0.6 && Math.abs(n.x - p.from.x) < Math.abs(n.y - p.from.y) ? 'tilt' : 'hold';
    }
    if (p.does === 'tilt') tilt(n.y - p.y);
    else { pan(p, n); if (n.d > 8 && p.d > 8) nearer(p.d / n.d, n.x, n.y); if (p.turns) twist(wrap(n.a - p.a), n.x, n.y); else if (Math.abs(wrap(n.a - p.from.a)) > TWIST) p.turns = true; }   // a pinch is never quite straight: it turns only when you mean it
    Object.assign(p, n);
  }
  canvas.addEventListener('pointerdown', (e) => {
    try { canvas.setPointerCapture(e.pointerId); } catch { /* a made-up touch */ } stop(); const p = spot(e); pts.set(e.pointerId, p); fling = null;
    tap = pts.size === 1 ? { ...p, at: e.timeStamp, turns: e.button === 2 || e.shiftKey } : null; pinch = pts.size === 2 ? begin() : null;
  }, opts);
  canvas.addEventListener('pointermove', (e) => {
    const p = pts.get(e.pointerId); if (!p || !cam) return; const q = spot(e); if (tap && !tap.far) { if (Math.hypot(q.x - tap.x, q.y - tap.y) < SLACK) return; tap.far = true; }   // a finger that taps is never quite still
    const was = { ...p }, dx = q.x - p.x, dy = q.y - p.y; Object.assign(p, q);
    if (pts.size === 2 && pinch) return pinched(); if (pts.size !== 1) return; if (tap?.turns) { view.yaw -= dx * 0.006; return tilt(dy); }
    pan(was, q); const ms = Math.max(1, e.timeStamp - (fling?.at ?? e.timeStamp - 16)), k = Math.min(1, ms / 60), v = fling ?? { x: 0, y: 0 }; fling = { x: v.x + (dx / ms - v.x) * k, y: v.y + (dy / ms - v.y) * k, at: e.timeStamp };
  }, opts);
  const up = (e) => {
    if (!pts.delete(e.pointerId)) return; pinch = pts.size === 2 ? begin() : null; const t = tap, q = spot(e), f = fling; fling = null; if (!pts.size) tap = null;
    if (!pts.size && f && e.timeStamp - f.at < 60 && Math.hypot(f.x, f.y) > 0.25) glide = { x: f.x, y: f.y };   // let go while moving: it glides on a little
    if (e.type !== 'pointerup' || !t || t.far || t.turns || pts.size || Math.hypot(q.x - t.x, q.y - t.y) >= SLACK || e.timeStamp - t.at > TAP_MS) return;
    const again = tapped && e.timeStamp - tapped.at < TAP_MS && Math.hypot(t.x - tapped.x, t.y - tapped.y) < 40; tapped = again ? null : { ...t, at: e.timeStamp };
    if (again) { const p = ground(t.x, t.y); if (p && Math.hypot(p.x, p.z) < reach * 1.2) view.go(p.x, p.z, zoom * 0.42); }
  };
  for (const end of ['pointerup', 'pointercancel']) canvas.addEventListener(end, up, opts);
  canvas.addEventListener('contextmenu', (e) => e.preventDefault(), opts);
  canvas.addEventListener('wheel', (e) => { e.preventDefault(); if (!cam) return; stop(); const p = spot(e); nearer(Math.exp(e.deltaY * 0.0012), p.x, p.y); }, { ...opts, passive: false });

  const view = {
    yaw, pitch, seen, ground, get zoom() { return zoom; }, set zoom(k) { zoom = clamp(k, nearest, farthest); }, get held() { return pts.size > 0; },
    go(x, z, to = zoom) { glide = null; const l = Math.hypot(x, z), k = l > reach ? reach / l : 1; fly = { x: x * k, z: z * k, zoom: clamp(to, nearest, farthest) }; },
    whole({ yaw: y = null, pitch: p = null } = {}) { view.go(0, 0, 1); fly.yaw = y; fly.pitch = p; },
    place(c, size, { room = 1.3, dt = 0 } = {}) {
      cam = c; box = { size, room };
      if (fly) {
        const k = 1 - Math.exp(-dt * 8), near = (a, b, e) => Math.abs(a - b) < e; seen.x += (fly.x - seen.x) * k; seen.z += (fly.z - seen.z) * k; zoom *= Math.pow(fly.zoom / zoom, k); if (fly.yaw != null) view.yaw += wrap(fly.yaw - view.yaw) * k; if (fly.pitch != null) view.pitch += (fly.pitch - view.pitch) * k;
        if (near(seen.x, fly.x, zoom * 0.004) && near(seen.z, fly.z, zoom * 0.004) && near(zoom / fly.zoom, 1, 0.002) && (fly.pitch == null || near(view.pitch, fly.pitch, 0.002)) && (fly.yaw == null || near(wrap(view.yaw - fly.yaw), 0, 0.002))) { seen.set(fly.x, 0, fly.z); zoom = fly.zoom; if (fly.pitch != null) view.pitch = fly.pitch; if (fly.yaw != null) view.yaw = fly.yaw; fly = null; }
      }
      stand(); if (glide && dt) { const k = Math.exp(-dt * 1000 / GLIDE), d = GLIDE * (1 - k), m = { x: canvas.clientWidth / 2, y: canvas.clientHeight / 2 }; pan(m, { x: m.x + glide.x * d, y: m.y + glide.y * d }); glide.x *= k; glide.y *= k; if (Math.hypot(glide.x, glide.y) < 0.01) glide = null; }
      return far();
    },
    free() { off.abort(); pts.clear(); stop(); pinch = tap = null; },
  };
  return view;
}
