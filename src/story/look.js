// Look around while a film plays (docs/opening-film.md, "Look around"; Phex: "so people see it's in game ... can we let them take control over the
// camera a bit?"). A drag turns the shot's own camera a little and pinching (or the wheel) brings it closer; let go, and it glides back.
//   const look = createLook(el, { onUse, onMove })     el: what the fingers are on; onUse: the first time; onMove: it changed (a film on pause draws again)
//     look.update(dt)            every frame that plays: glides back `REST` seconds after the last finger
//     look.lens(v, shot)         v { eye, look, fov, focus, tilt } -> the same, turned; and by the shot's own `turn` [yaw, pitch, zoom], if it has one (set in the studio, src/story/film-file.js)     .dragged   the finger that just left was a drag, not a tap
//     .free = true               the camera stays where it is and the head turns all the way round, as far as the finger goes; .stay = true: it does not glide back (strike.js)     .touched   somebody moved it since this was last set to false
//     look.yaw, .pitch, .zoom    how far (rad, rad, 1 to 1.8)     look.reset()
export const REST = 1.4; // seconds it stays where you left it
const FREE = { yaw: 0.7, up: 0.4, down: 0.4, round: 0.75 }, INSIDE = { yaw: 0.42, up: 0.16, down: 0.12, round: 0.3 }; // round: how much of it is a way round the thing, the rest turns the head. Inside, walls and the floor are near
const NEAR = new Set(['bridge', 'deck', 'land']), roomOf = (s) => (s.set === 'hall' || NEAR.has(s.id) ? INSIDE : FREE), hold = (x, a, b) => Math.max(a, Math.min(b, x)), soft = (x) => Math.tanh(x); // soft: the end of the way is felt, not hit

export function createLook(el, { onUse, onMove } = {}) {
  const fingers = new Map(); let yaw = 0, pitch = 0, zoom = 1, rest = 0, gone = 0, apart = 0, used = false;
  const gap = () => { const [a, b] = [...fingers.values()]; return Math.hypot(a.x - b.x, a.y - b.y); }, moved = () => { rest = REST; L.touched = true; if (!used) { used = true; onUse?.(); } onMove?.(); };
  const L = {
    dragged: false, free: false, stay: false, touched: false, get yaw() { return yaw; }, get pitch() { return pitch; }, get zoom() { return zoom; }, get held() { return fingers.size > 0; }, get used() { return used; },
    turn(x, y) { yaw = L.free ? Math.atan2(Math.sin(yaw + x), Math.cos(yaw + x)) : hold(yaw + x, -2, 2); pitch = L.free ? hold(pitch + y * 0.6, -0.7, 0.9) : hold(pitch + y, -2, 2); moved(); }, nearer(k) { zoom = hold(zoom * k, 1, 1.8); moved(); },
    reset() { L.free = L.stay = false; yaw = pitch = rest = 0; zoom = 1; },
    update(dt) { if (fingers.size || L.stay) return; if (rest > 0) { rest -= dt; return; } const k = Math.exp(-dt * 2.2); yaw *= k; pitch *= k; zoom = 1 + (zoom - 1) * k; if (Math.abs(yaw) + Math.abs(pitch) + zoom - 1 < 1e-4) { yaw = pitch = 0; zoom = 1; } },
    lens(v, shot) {
      const [y0, p0, z0] = shot.turn ?? [0, 0, 1], a = yaw + y0, b = pitch + p0, own = L.free; if (!a && !b && zoom * z0 === 1) return v; const R = roomOf(shot), y = own ? a : soft(a) * R.yaw, p = own ? b : soft(b) * (b > 0 ? R.up : R.down), d = [0, 1, 2].map((i) => v.look[i] - v.eye[i]), l = Math.hypot(...d) || 1, far = Math.min(v.focus ?? l, shot.set === 'hall' ? 14 : 60, l * 2), mid = d.map((x, i) => v.eye[i] + x / l * far);
      const spun = (q, a, b) => { const c = Math.cos(a), s = Math.sin(a), x = q[0] * c + q[2] * s, z = q[2] * c - q[0] * s, flat = Math.hypot(x, z) || 1e-6, up = hold(Math.atan2(q[1], flat) + b, -1.4, 1.4), n = Math.hypot(...q); return [x / flat * Math.cos(up) * n, Math.sin(up) * n, z / flat * Math.cos(up) * n]; };
      if (own) { const to = spun(d, y, p), away = hold(Math.hypot(y, p) * 1.6, 0, 1); return { ...v, look: to.map((x, i) => v.eye[i] + x), fov: v.fov / hold(zoom * z0, 1, 1.8) + (v.fov < 50 ? (50 - v.fov) * away : 0), ...(v.film ? { film: { ...v.film, blur: v.film.blur * (1 - away) } } : {}) }; } // away from the thing: a wider and a sharp picture
      const eye = spun(d.map((x) => -x / l * far), -y * R.round, p * R.round).map((x, i) => mid[i] + x), to = spun(mid.map((x, i) => x - eye[i]), y * (1 - R.round) * 1.4, -p * (1 - R.round)); // round the thing, then the head
      return { ...v, eye, look: to.map((x, i) => eye[i] + x), fov: v.fov / hold(zoom * z0, 1, 1.8) };
    },
  };
  el.style.touchAction = 'none';
  el.addEventListener('pointerdown', (e) => { if (e.button) return; fingers.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (fingers.size === 1) { gone = 0; L.dragged = false; } if (fingers.size === 2) { apart = gap(); L.dragged = true; } try { el.setPointerCapture(e.pointerId); } catch { /* a simulated finger */ } });
  el.addEventListener('pointermove', (e) => { const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f.x, dy = e.clientY - f.y; f.x = e.clientX; f.y = e.clientY; if (fingers.size === 2) { const now = gap(); if (apart > 0) L.nearer(now / apart); apart = now; return; } gone += Math.hypot(dx, dy); if (gone < 8) return; L.dragged = true; const w = Math.max(200, Math.min(el.clientWidth, el.clientHeight * 1.6)); L.turn(dx / w * 2.6, dy / w * 2.6); });
  for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, (e) => { fingers.delete(e.pointerId); apart = 0; });
  el.addEventListener('wheel', (e) => { e.preventDefault(); L.nearer(Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
  return L;
}
