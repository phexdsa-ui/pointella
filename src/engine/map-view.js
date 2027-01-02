// A flat world to look at from above and from the side, moved like a map (docs/engine.md, "Moving over a map"). The same fingers as in Last Man
// Standing's 3D fights (map-fingers.js): one moves it, two zoom to the spot between them, turned they turn it, both up or down
// tilt it; two taps fly to that spot. With a mouse: the wheel zooms to the pointer, the right button or Shift turns and tilts.
//
//   const view = createMapView(canvas, { yaw, pitch, nearest, farthest, low, high, reach })   nearest, farthest: how far the zoom goes, 1 is the
//                                     whole thing; low, high: how far it tilts (rad), above 0; reach: how far from the middle you can go
//                                     tap(x, y): a tap there, px of the canvas; round(): true while it follows something: one finger then turns and tilts
//                                     also: { el, on() }: another element whose fingers move it too, while on() says so; flies(): false: two taps do not fly there
//     view.place(cam, size, { room, dt })   every frame: the camera round the spot looked at. That spot stays at 0,0,0: the page puts its
//                                     world at minus view.seen. `size` long at most is whole in the picture at zoom 1; dt: seconds
//     view.go(x, z, zoom)             flies there; without a zoom it stays as near as it is
//     view.whole({ yaw, pitch, zoom }) flies to all of it
//     view.lean(pitch)                tilts there, going on with the flight it is on
//     view.ground(x, y)               the spot of the world's floor under x, y of the canvas, or null: the sky
//     view.seen                       the spot looked at now
//     view.yaw, .pitch, .zoom         read or set (rad, rad, times the distance)
//     view.held                       a finger is on it
//     view.free()                     no longer listens
import * as THREE from 'three';
import { mapFingers } from './map-fingers.js';

const GLIDE = 130;   // ms a throw goes on
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), clamp = (x, a, b) => Math.max(a, Math.min(b, x));

export function createMapView(canvas, { yaw = 0.35, pitch = 0.8, nearest = 0.05, farthest = 1.6, low = 0.12, high = 1.52, reach = 10, tap = null, round = () => false, also = null, flies = () => true } = {}) {
  const seen = new THREE.Vector3(), ray = new THREE.Raycaster(), FLOOR = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), at = new THREE.Vector2();
  let held = 0, cam = null, box = { size: 1, room: 1 }, zoom = 1, fly = null, glide = null;
  const keep = () => { const l = Math.hypot(seen.x, seen.z); if (l > reach) seen.multiplyScalar(reach / l); seen.y = 0; };
  const far = () => { const fit = Math.tan(cam.fov * Math.PI / 360) * Math.min(1, cam.aspect); return box.size / 2 / fit * box.room * zoom; };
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
  const listen = (el, on) => mapFingers(el, {
    ready: () => !!cam && on(), hold: (n) => { if (!on()) return; if (n > held) stop(); held = n; }, wheel: stop, zoom: nearer, twist, tilt, pan: (from, by) => pan(from, { x: from.x + by.x, y: from.y + by.y }),
    orbit: (dx, dy) => { view.yaw -= dx * 0.006; tilt(dy); }, glide: (v) => { glide = v; }, turns: round, steady: round, ...(tap && { tap }),
    twice: (x, y) => { if (!flies()) return; const p = ground(x, y); if (p && Math.hypot(p.x, p.z) < reach * 1.2) view.go(p.x, p.z, zoom * 0.42); },
  });
  const fingers = [listen(canvas, () => true), ...(also ? [listen(also.el, also.on)] : [])];

  const view = {
    yaw, pitch, seen, ground, get zoom() { return zoom; }, set zoom(k) { zoom = clamp(k, nearest, farthest); }, get held() { return fingers[0].held > 0 || !!also?.on() && fingers[1].held > 0; },
    go(x, z, to = zoom) { glide = null; const l = Math.hypot(x, z), k = l > reach ? reach / l : 1; fly = { x: x * k, z: z * k, zoom: clamp(to, nearest, farthest) }; },
    lean(p) { if (!fly) view.go(seen.x, seen.z); fly.pitch = clamp(p, low, high); },
    whole({ yaw: y = null, pitch: p = null, zoom: z = 1 } = {}) { view.go(0, 0, z); fly.yaw = y; fly.pitch = p; },
    place(c, size, { room = 1.3, dt = 0 } = {}) {
      cam = c; box = { size, room };
      if (fly) {
        const k = 1 - Math.exp(-dt * 8), near = (a, b, e) => Math.abs(a - b) < e; seen.x += (fly.x - seen.x) * k; seen.z += (fly.z - seen.z) * k; zoom *= Math.pow(fly.zoom / zoom, k); if (fly.yaw != null) view.yaw += wrap(fly.yaw - view.yaw) * k; if (fly.pitch != null) view.pitch += (fly.pitch - view.pitch) * k;
        if (near(seen.x, fly.x, zoom * 0.004) && near(seen.z, fly.z, zoom * 0.004) && near(zoom / fly.zoom, 1, 0.002) && (fly.pitch == null || near(view.pitch, fly.pitch, 0.002)) && (fly.yaw == null || near(wrap(view.yaw - fly.yaw), 0, 0.002))) { seen.set(fly.x, 0, fly.z); zoom = fly.zoom; if (fly.pitch != null) view.pitch = fly.pitch; if (fly.yaw != null) view.yaw = fly.yaw; fly = null; }
      }
      stand(); if (glide && dt) { const k = Math.exp(-dt * 1000 / GLIDE), d = GLIDE * (1 - k), m = { x: canvas.clientWidth / 2, y: canvas.clientHeight / 2 }; pan(m, { x: m.x + glide.x * d, y: m.y + glide.y * d }); glide.x *= k; glide.y *= k; if (Math.hypot(glide.x, glide.y) < 0.01) glide = null; }
      return far();
    },
    free() { for (const f of fingers) f.free(); stop(); },
  };
  return view;
}
