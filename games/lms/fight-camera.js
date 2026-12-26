// Last Man Standing: the camera of the 3D fight (fight-3d.js, docs/lms/battles.md). Phex, 2026-12-26: "following a fleet needs to be
// fine tuned", "repositioning camera needs to be cinematic while not folllowing", "when the player decides to interact the zoom needs
// to be better. also flat surface view". It looks at one point (look) from an angle (view.yaw, view.pitch) and a distance (view.dist).
// Who moves it (mode):
//   free     you: move, turn, zoom to the spot under your fingers, like a map (Phex: "it rotates most of the time").
//            The spot turns with the battle, so it stays where you put it
//   follow   behind and above one fleet, through its curves; beaten, the nearest of its group is next
//   cinema   nobody for IDLE seconds: one shot after the other, where the most is going on, with a flight between them
// flat goes with free and follow: straight from above, like the map.
//
//   const c = createFightCamera({ cam, size, world })
//     size(): { width, height } CSS px     world: what there is to see, all in the view's own space:
//       middle(to)     the middle of the fleets        fleets()   [{ fid, pos, a, way, team, group, heat, flag, target }]   target: whom it flies at
//       groups()       [{ id, pos, a, r, out, fid }]     big()      the monster or the mothership in the middle is so wide, else 0
//       reach()        how far out the groups are
//   c.start({ yaw, pitch, want })       another fight, the flight in begins
//   c.move(dt, k, spin)                 every frame; k: 0..1 how far the flight in is; spin: rad a second the battle turns
//   c.hold(n)                           n fingers are on the screen
//   c.pan(dx, dy)  c.zoom(k, x, y)  c.twist(a, x, y)  c.tilt(dy)  c.orbit(dx, dy)  c.dive(x, y)    px on the screen; twist: rad, clockwise,
//                                       round the spot at x, y; orbit: turn and tilt at once (a mouse); dive: a double tap flies there
//   c.grab(x, y)                        a finger or a pinch begins there: how far away that spot is
//   c.follow(fid)                       null: no more
//   c.setFlat(on)  c.pick(x, y)         the fleet at that spot of the screen, or null
//   c.view, c.look, c.mode, c.flat, c.fid, c.shot    c.idle: seconds since the last touch; c.auto = false: no cinema (tests)
import * as THREE from 'three';

export const IDLE = 8;                                  // seconds without a touch, then the shots begin
export const NEAR = 5;                                  // as close as you come: one ship fills the picture
const TOP = Math.PI / 2, TAP = 44;                      // px round a finger that count as the fleet
const FOLLOW = { dist: 19, pitch: 0.34, ahead: 0.3 };   // behind a fleet, and how far ahead of it the camera looks
const FLY = 2.6;                                        // seconds from one shot to the next
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (k) => k * k * (3 - 2 * k), soft = (dt, rate) => 1 - Math.exp(-dt * rate);
const turn = (v, a) => { const c = Math.cos(a), s = Math.sin(a), x = v.x; v.x = x * c - v.z * s; v.z = x * s + v.z * c; };   // the way angles on the map go

export function createFightCamera({ cam, size, world }) {
  const view = { yaw: 0, pitch: 0.42, dist: 60, want: 60, drift: 1 };   // want: the distance it goes to; drift: 1 until the first touch
  const look = V(), mid = V(), off = V(), offTo = V(), t1 = V(), t2 = V(), dir = V(), last = V();
  let mode = 'free', flat = false, fingers = 0, idle = 0, home = { yaw: 0, pitch: 0.4, want: 60 }, first = true;
  let tilt = null;                 // { pitch }: it glides to that pitch, until a finger tilts it
  let F = null, depth = null;      // F: the fleet followed { fid, team, group, turned: your own turn on top, t: seconds }; depth: how far the pinched spot is
  let shot = null, from = null, tried = [];
  const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const room = () => { const { width: w, height: h } = size(); return h > w ? Math.min(1.95, 1.05 * h / Math.max(1, w)) : 1; };   // upright the picture is narrow: further away
  const most = () => Math.max(400, fit(1) * 1.15);   // out until all of it is in the picture (Phex: "maximum zoom doesnt show all")
  const free = () => { mode = 'free'; F = null; shot = from = null; off.subVectors(look, mid); offTo.copy(off); view.want = view.dist; };
  const touched = () => { idle = 0; view.drift = 0; if (mode === 'cinema') free(); };

  // ---------- where the camera stands ----------
  function place(k = 1) {
    const pitch = 1.45 + (view.pitch - 1.45) * k, d = view.dist * room() * (2.1 - 1.1 * k), yaw = view.yaw - (1 - k) * 0.9, c = Math.cos(yaw), s = Math.sin(yaw), up = Math.sin(pitch), out = Math.cos(pitch);
    cam.position.set(c * out * d, up * d, s * out * d).add(look); cam.up.set(-c * up, out, -s * up);   // up is right also from straight above
    cam.lookAt(look.x, look.y - d * 0.017 * out, look.z); cam.updateMatrixWorld();
    const near = clamp(d * 0.008, 0.5, 12), far = Math.max(2000, d * 3); if (Math.abs(near - cam.near) > cam.near * 0.1 || far !== cam.far) { cam.near = near; cam.far = far; cam.updateProjectionMatrix(); }   // a huge battle from far out is behind no edge
  }
  // a spot of the screen, that far ahead of the camera
  function at(x, y, far, to) { const { width: w, height: h } = size(); to.set(x / w * 2 - 1, 1 - y / h * 2, 0.5).unproject(cam).sub(cam.position); cam.getWorldDirection(dir); return to.multiplyScalar(far / to.dot(dir)).add(cam.position); }
  const ahead = (p) => { cam.getWorldDirection(dir); return t2.subVectors(p, cam.position).dot(dir); };
  function onScreen(p) { const { width: w, height: h } = size(); t2.copy(p).project(cam); return t2.z > 1 ? null : [(t2.x + 1) / 2 * w, (1 - t2.y) / 2 * h]; }
  function pick(x, y, px = TAP) {   // among those under the finger the nearest to it; one far behind counts less
    let best = null, least = px; for (const f of world.fleets()) { const q = onScreen(f.pos); if (!q) continue; const d = Math.hypot(q[0] - x, q[1] - y) + Math.min(12, cam.position.distanceTo(f.pos) * 0.03); if (d < least) { least = d; best = f; } }
    return best;
  }
  function deepAt(x, y) {   // what is there: a fleet, else the plane the battle lies in
    const f = pick(x, y, 70); if (f) return ahead(f.pos);
    const d = view.dist * room(); at(x, y, 1, t1); dir.subVectors(t1, cam.position); if (dir.y < -0.02) { const far = ahead(t1.copy(cam.position).addScaledVector(dir, (look.y - cam.position.y) / dir.y)); if (far > 0 && far < d * 2.2) return far; }
    return d;
  }
  // you never lose the battle: the point looked at stays near it
  const keep = () => { const r = Math.max(world.reach() + 70, view.want * 0.4), l = Math.hypot(offTo.x, offTo.z); if (l > r) { offTo.x *= r / l; offTo.z *= r / l; } offTo.y = clamp(offTo.y, -40, 40); };

  // ---------- your fingers ----------
  function orbit(dx, dy) {
    touched(); view.yaw += dx * 0.006; if (F) F.turned += dx * 0.006; lean(dy);
  }
  function lean(dy) { touched(); if (flat) return; tilt = null; view.pitch = clamp(view.pitch + dy * 0.005, -0.5, 1.45); }
  function twist(a, x, y) {   // the spot between the fingers stays there, the rest turns round it with them
    touched(); if (F) F.turned -= a; view.yaw -= a; if (F) return;
    const p = at(x, y, depth ?? deepAt(x, y), t1).sub(mid); for (const o of [off, offTo]) { o.sub(p); turn(o, -a); o.add(p); }
    look.copy(mid).add(off); place();   // more of the same touch may follow before the next frame
  }
  function pan(dx, dy) {   // along the battle's plane, the spot stays under the finger
    touched(); if (F) follow(null);   // you go somewhere else
    const { height: h } = size(), far = depth ?? view.dist * room(), px = 2 * far * Math.tan(cam.fov * Math.PI / 360) / h, c = Math.cos(view.yaw), s = Math.sin(view.yaw), v = dy * px / Math.max(0.4, Math.sin(Math.abs(view.pitch)));
    offTo.x += s * -dx * px - c * v; offTo.z += -c * -dx * px - s * v; keep();
  }
  function zoom(k, x = null, y = null) {   // to the spot at x, y: it stays where it is on the screen
    touched(); const to = clamp(view.want * k, NEAR, most()), real = to / view.want;
    if (x != null && mode === 'free') { const p = at(x, y, depth ?? deepAt(x, y), t1).sub(mid); offTo.sub(p).multiplyScalar(real).add(p); keep(); if (depth != null) depth *= real; }
    view.want = to;
  }
  function dive(x, y) {   // a double tap: that spot comes to the middle, and closer
    touched(); if (F) { view.want = Math.max(NEAR, view.want * 0.55); return; }
    const p = at(x, y, deepAt(x, y), t1).sub(mid); offTo.copy(p); keep(); view.want = Math.max(NEAR * 1.6, view.want * 0.42);
  }
  function follow(fid) {
    touched(); if (fid == null) { if (F) free(); return; }
    const f = world.fleets().find((q) => q.fid === fid); if (!f) return;
    const was = F; mode = 'follow'; F = { fid, team: f.team, group: f.group, turned: 0, t: 0 }; if (!was) { view.want = Math.min(view.want, flat ? 60 : FOLLOW.dist); if (!flat) tilt = { pitch: FOLLOW.pitch }; }
    last.copy(f.pos);
  }
  function setFlat(on) { if (on === flat) return; touched(); flat = on; if (on && !F) { view.want = fit(1); offTo.set(0, 0, 0); } tilt = { pitch: on ? TOP : home.pitch }; if (!on && F) F.turned = 0; }

  // ---------- behind a fleet ----------
  function chase(dt) {
    const all = world.fleets(); let f = all.find((q) => q.fid === F.fid);
    if (!f) {   // beaten or gone: the nearest of its group, else of its side
      const by = (list) => list.reduce((a, q) => (!a || q.pos.distanceTo(last) < a.pos.distanceTo(last) ? q : a), null), own = all.filter((q) => q.team === F.team);
      f = by(own.filter((q) => q.group === F.group && F.group != null)) ?? by(own); if (!f) { free(); return false; }
      F.fid = f.fid; F.group = f.group; F.t = 0;
    }
    F.t += dt; last.copy(f.pos); const k = Math.min(1, F.t / 1.6), rate = 1 + 5 * ease(k);   // it sets off gently
    t1.copy(f.pos);
    if (!flat) {   // a little ahead, to the side of whom it flies at: both are in the picture
      dir.set(Math.cos(f.a), 0, Math.sin(f.a)); if (f.target) { t2.subVectors(f.target, f.pos); const l = t2.length(); if (l > 1) dir.addScaledVector(t2.divideScalar(l), 0.8).normalize(); }
      t1.addScaledVector(dir, view.dist * FOLLOW.ahead * ease(k)); view.yaw += wrap(f.a + Math.PI + F.turned - view.yaw) * soft(dt, 1.3 * k);
    }
    look.lerp(t1, soft(dt, rate)); return true;
  }

  // ---------- the shots, while nobody steers ----------
  // how far away that part of the fleets is in the picture, whichever way it is held
  function fit(part) {
    const { width: w, height: h } = size(), far = world.fleets().map((f) => f.pos.distanceTo(mid)).sort((a, b) => a - b), r = far.length ? far[Math.floor((far.length - 1) * part)] + 5 : 0;
    return Math.max(30, r / (Math.tan(cam.fov * Math.PI / 360) * Math.min(1, w / Math.max(1, h)) * room() * 0.86));
  }
  function ends(b) {   // the last and the first fleet of a group, the way it flies
    const c = Math.cos(b.a), s = Math.sin(b.a), own = world.fleets().filter((f) => f.group === b.id).map((f) => [f.pos, f.pos.x * c + f.pos.z * s]).sort((x, y) => x[1] - y[1]); return own.length ? [own[0][0], own.at(-1)[0]] : [b.pos, b.pos];
  }
  const SHOTS = {
    // all of it, turning slowly and coming closer
    wide: { s: 8, pick: () => ({ far: fit(0.8) }), at: (q, u, p) => { p.look.copy(mid); p.yaw = home.yaw - 0.25 + u * 0.5; p.pitch = clamp(home.pitch + 0.12 - u * 0.14, 0.2, 1); p.dist = q.far * (1.04 - 0.18 * u); } },
    // along a group, low, from its tail to its head
    along: { s: 9, pick: () => { const g = best(world.groups(), (b) => b.r + (b.out ? 0 : 4)); return g && { gid: g.id, side: Math.random() < 0.5 ? 1 : -1 }; },
      at: (q, u, p) => { const b = world.groups().find((g) => g.id === q.gid); if (!b) return false; const [tail, head] = ends(b); p.look.lerpVectors(tail, head, 0.1 + 0.8 * u); p.yaw = b.a + Math.PI + q.side * (0.75 + 0.55 * u); p.pitch = 0.2 + 0.08 * u; p.dist = 13 + b.r * 0.22; } },
    // close behind a group on its way to the enemy
    attack: { s: 8, pick: () => { const g = best(world.groups().filter((b) => b.out && b.fid != null), (b) => b.r); return g && { gid: g.id, side: Math.random() < 0.5 ? 1 : -1 }; },
      at: (q, u, p) => { const b = world.groups().find((g) => g.id === q.gid); if (!b) return false; p.look.set(Math.cos(b.a), 0, Math.sin(b.a)).multiplyScalar(4).add(ends(b)[0]); p.yaw = b.a + Math.PI + q.side * (0.3 - 0.35 * u); p.pitch = 0.26; p.dist = 16 + b.r * 0.3; } },
    // where the most ships blow up, best a flagship's fleet
    fire: { s: 7, pick: () => { const f = best(world.fleets().filter((q) => q.heat > 0.4), (q) => q.heat * (q.flag ? 1.6 : 1)); return f && { fid: f.fid, spot: f.pos.clone(), side: Math.random() < 0.5 ? 1 : -1, yaw: view.yaw }; },
      at: (q, u, p) => { const f = world.fleets().find((o) => o.fid === q.fid); if (f) q.spot.copy(f.pos); p.look.copy(q.spot); p.yaw = q.yaw + q.side * u * 0.9; p.pitch = 0.3 - 0.08 * u; p.dist = 17 - 4 * u; } },
    // the monster or the mothership from below
    big: { s: 8, pick: () => (world.big() ? { yaw: view.yaw } : null), at: (q, u, p) => { p.look.set(0, 0, 0); p.yaw = q.yaw + 0.3 + u * 0.7; p.pitch = 0.1 + 0.16 * u; p.dist = world.big() * (1.5 - 0.2 * u); } },
  };
  const best = (list, worth) => list.reduce((a, q) => (!a || worth(q) * (0.7 + Math.random() * 0.6) > a.w ? { q, w: worth(q) } : a), null)?.q ?? null;
  const pose = { look: V(), yaw: 0, pitch: 0, dist: 0 };
  function next() {
    // all of it first and after every third; else the kind not seen for longest that has something to show, fire before the rest
    const turnOf = (n) => { const i = tried.lastIndexOf(n); return i < 0 ? 99 : tried.length - i; };
    const names = !tried.length || turnOf('wide') > 3 ? ['wide'] : ['fire', 'attack', 'big', 'along'].filter((n) => n !== tried.at(-1)).sort((a, b) => turnOf(b) - turnOf(a));
    for (const n of [...names, 'wide']) { const q = SHOTS[n].pick(); if (!q) continue; shot = { name: n, t: 0, s: SHOTS[n].s, ...q }; tried.push(n); if (tried.length > 12) tried.shift(); break; }
    from = { look: look.clone(), yaw: view.yaw, pitch: view.pitch, dist: view.dist };
  }
  function cinema(dt, spin) {
    if (!shot || shot.t >= shot.s) next();
    shot.t += dt; from.yaw += spin * dt; turn(from.look, spin * dt); if (shot.yaw != null) shot.yaw += spin * dt;
    if (SHOTS[shot.name].at(shot, Math.min(1, shot.t / shot.s), pose) === false) { next(); SHOTS[shot.name].at(shot, 0, pose); }
    const k = ease(Math.min(1, shot.t / FLY));   // from where it was to the shot, which runs already
    look.lerpVectors(from.look, pose.look, k); view.pitch = from.pitch + (pose.pitch - from.pitch) * k; view.dist = view.want = from.dist * (pose.dist / from.dist) ** k; view.yaw = from.yaw + wrap(pose.yaw - from.yaw) * k;
  }

  const c = {
    view, look, auto: true, get mode() { return mode; }, get flat() { return flat; }, get fid() { return F?.fid ?? null; }, get shot() { return shot?.name ?? null; }, get idle() { return idle; }, set idle(v) { idle = v; },
    start(o) { home = { ...o }; Object.assign(view, o, { dist: o.want, drift: 1 }); mode = 'free'; F = shot = from = tilt = depth = null; tried = []; fingers = 0; first = true; idle = IDLE - 2; off.set(0, 0, 0); offTo.set(0, 0, 0); if (flat) view.pitch = TOP; },
    move(dt, k = 1, spin = 0) {
      world.middle(t1); if (first) mid.copy(t1); else mid.lerp(t1, soft(dt, 1.5)); first = false;
      home.yaw += spin * dt; view.yaw += spin * dt;   // along with the battle: the sides stay where they are on the screen, the sky goes by
      if (k >= 1 && !fingers) idle += dt;
      if (mode === 'free' && !flat && c.auto && !fingers && idle > IDLE && k >= 1 && !still()) { mode = 'cinema'; shot = null; tilt = null; }
      if (tilt) { view.pitch += (tilt.pitch - view.pitch) * soft(dt, 4); if (Math.abs(tilt.pitch - view.pitch) < 0.002) { view.pitch = tilt.pitch; tilt = null; } }
      if (mode === 'cinema') cinema(dt, spin);
      else {
        const rate = fingers ? 16 : mode === 'follow' ? 2.6 : 7;   // the point and the distance at one pace: the spot zoomed to stays put
        turn(off, spin * dt); turn(offTo, spin * dt); view.dist += (view.want - view.dist) * soft(dt, rate); off.lerp(offTo, soft(dt, rate));
        if (mode === 'free' || !chase(dt)) look.copy(mid).add(off);
      }
      place(ease(k));
    },
    hold(n) { fingers = n; if (!n) depth = null; if (n) touched(); }, grab(x, y) { depth = deepAt(x, y); },
    orbit, pan, zoom, twist, tilt: lean, dive, follow, setFlat, pick: (x, y) => pick(x, y)?.fid ?? null, spot: (x, y) => at(x, y, deepAt(x, y), V()), onScreen,
  };
  return c;
}
