// Last Man Standing: the camera of the 3D fight (fight-3d.js, docs/lms/battles.md). Phex, 2026-12-26: "following a fleet needs to be
// fine tuned", "repositioning camera needs to be cinematic while not folllowing", "when the player decides to interact the zoom needs
// to be better. also flat surface view". It looks at one point (look) from an angle (view.yaw, view.pitch) and a distance (view.dist).
// Who moves it (mode):
//   free     you: move, turn, zoom to the spot under your fingers, like a map (Phex: "it rotates most of the time").
//            The spot turns with the battle, so it stays where you put it
//   follow   behind and above one fleet, through its curves; beaten, the nearest of its group is next. A finger turns and tilts round it,
//            and that angle stays
//   cinema   one shot after the other, where the most is going on, with a flight between them
// What you chose for free (style; Phex, 2026-12-27: "we got flat, cinematic, focused, free with timer to cinematic or on event (end), total
// free (only end takes over)"): 'free' (nobody for IDLE seconds: the shots), 'locked' (no shots), 'flat' (straight from above, no shots). A
// fleet followed is never flat ("flat + focused shouldnt be possible"); let go, it is as you had chosen.
//
//   const c = createFightCamera({ cam, size, world })
//     size(): { width, height } CSS px     world: what there is to see, all in the view's own space:
//       middle(to)     the middle of the fleets        fleets()   [{ fid, pos, a, way, team, group, heat, flag, beams, lead, target }]   flag: what its flagship does; beams: it fires them; lead: with a mothership; target: where the one is it shoots at, or null
//       groups()       [{ id, pos, a, r, out, fid }]     big()      the monster or the mothership in the middle is so wide, else 0
//       reach()        how far out the groups are       falls()   [{ p, left, age, lead }]   the flagships going down, for so many seconds still; lead: a mothership
//   c.start({ yaw, pitch, want })       another fight, the flight in begins
//   c.move(dt, k, spin)                 every frame; k: 0..1 how far the flight in is; spin: rad a second the battle turns
//   c.hold(n)                           n fingers are on the screen
//   c.pan(dx, dy)  c.zoom(k, x, y)  c.twist(a, x, y)  c.tilt(dy)  c.orbit(dx, dy)  c.dive(x, y)    px on the screen; twist: rad, clockwise,
//                                       round the spot at x, y; orbit: turn and tilt at once (a mouse); dive: a double tap flies there
//   c.grab(x, y)                        a finger or a pinch begins there: how far away that spot is
//   c.follow(fid)                       null: no more
//   c.setStyle('free' | 'locked' | 'flat' | 'cinema')   cinema: the shots begin now, a touch makes it free    c.style: which it is now, 'follow' too
//   c.left                              seconds until the shots begin, or null: they do not
//   c.pick(x, y)                        the fleet at that spot of the screen, or null
//   c.rest(on)                          the fight is over: all who are left in the picture, no shots
//   c.samples                           camera samples (shots.js) the shots use; Phex's own are added by the simulator
//   c.sample                            the one that is shown just now, or null
//   c.mark                              the fleet a sample is made with (the editor, games/sim/shot-editor.js), or null: it has its name and its target's on the screen
//   c.record(kind, fid)                 how it stands now as a sample's view, or null: that fleet is gone
//   c.peek(sample, u, fid)              stands there at once, u: 0 its start .. 1 its end; false: that fleet is gone
//   c.play(sample, fid, done)           flies it once, then it is yours again
//   c.seen(sample)                      { of, free }: with so many of the fleets it could show now nothing is in the way
//   c.fits(kind)                        a fleet such a sample would be shown with now, each time another, or null
//   c.view, c.look, c.mode, c.flat, c.fid, c.shot, c.subject (the fleet it shows), c.target (where the one is it shoots at)   c.idle: seconds since the last touch; c.auto = false: no cinema (tests)
import * as THREE from 'three';
import { cleanView, SAVED } from './shots.js';

export const IDLE = 8;                                  // seconds without a touch, then the shots begin
export const NEAR = 5;                                  // as close as you come: one ship fills the picture
const TOP = Math.PI / 2, TAP = 44;                      // px round a finger that count as the fleet
const FOLLOW = { dist: 19, pitch: 0.34, ahead: 0.3 };   // behind a fleet, and how far ahead of it the camera looks, in parts of its distance
const MOURN = 3.4;                                      // seconds it stays with a fleet that blows up
const FLY = [1.6, 3.4];                                 // seconds from one shot to the next, longer the further it is
const SOON = 1.3, RUSH = 5, CLOSE = 28;               // a flagship going down for less than SOON seconds is worth a look, also from a shot that is there for RUSH; CLOSE: so near an enemy it is a fight worth seeing
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (k) => k * k * (3 - 2 * k), soft = (dt, rate) => 1 - Math.exp(-dt * rate);
const turn = (v, a) => { const c = Math.cos(a), s = Math.sin(a), x = v.x; v.x = x * c - v.z * s; v.z = x * s + v.z * c; };   // the way angles on the map go

export function createFightCamera({ cam, size, world }) {
  const view = { yaw: 0, pitch: 0.42, dist: 60, want: 60, drift: 1 };   // want: the distance it goes to; drift: 1 until the first touch
  const look = V(), mid = V(), off = V(), offTo = V(), t1 = V(), t2 = V(), dir = V(), last = V();
  let mode = 'free', style = 'free', flat = false, fingers = 0, idle = 0, home = { yaw: 0, pitch: 0.4, want: 60 }, first = true;
  let tilt = null;                 // { pitch }: it glides to that pitch, until a finger tilts it
  let F = null, depth = null;      // F: the fleet followed { fid, team, group, own: the angle is yours, prey: where its target is, t: seconds }; depth: how far the pinched spot is
  let shot = null, from = null, tried = [], shown = [], resting = false, samples = [...SAVED], mark = null;   // resting: the result is on the screen, no shots, just slowly round who is left
  const wide = (f) => (f?.lead ? 1.45 : 1);   // one with a mothership needs more room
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
    touched(); view.yaw += dx * 0.006; if (F) F.own = true; lean(dy);
  }
  function lean(dy) { touched(); if (flat) return; tilt = null; if (F) F.own = true; view.pitch = clamp(view.pitch + dy * 0.005, -0.5, 1.45); }
  function twist(a, x, y) {   // the spot between the fingers stays there, the rest turns round it with them
    touched(); view.yaw -= a; if (F) { F.own = true; return; }
    const p = at(x, y, depth ?? deepAt(x, y), t1).sub(mid); for (const o of [off, offTo]) { o.sub(p); turn(o, -a); o.add(p); }
    look.copy(mid).add(off); place();   // more of the same touch may follow before the next frame
  }
  function pan(dx, dy) {   // along the battle's plane, the spot stays under the finger
    touched(); if (F) follow(null);   // you go somewhere else
    const { height: h } = size(), far = depth ?? view.dist * room(), px = 2 * far * Math.tan(cam.fov * Math.PI / 360) / h * (cam.view?.enabled ? cam.view.height / cam.view.fullHeight : 1), c = Math.cos(view.yaw), s = Math.sin(view.yaw), v = dy * px / Math.max(0.4, Math.sin(Math.abs(view.pitch)));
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
  function follow(fid) {   // once more the same fleet: from behind again
    touched(); if (fid == null) { if (F) { free(); if (style === 'flat') setStyle('flat'); } return; }
    const f = world.fleets().find((q) => q.fid === fid); if (!f) return;
    const was = F; mode = 'follow'; flat = false; F = { fid, team: f.team, group: f.group, own: false, prey: null, t: 0 }; if (!was) view.want = Math.min(view.want, FOLLOW.dist * wide(f)); if (!was || was.own) tilt = { pitch: FOLLOW.pitch };
    last.copy(f.pos);
  }
  function setStyle(to) {
    touched(); if (F) free(); if (to === 'cinema') { style = 'free'; if (flat) flat = false; mode = 'cinema'; shot = tilt = null; return; }
    const was = flat; style = to; flat = to === 'flat'; if (flat) { view.want = fit(1); offTo.set(0, 0, 0); tilt = { pitch: TOP }; } else if (was) tilt = { pitch: home.pitch };
  }

  // ---------- behind a fleet ----------
  // The fleet in front, whom it shoots at behind it, both in the picture (Phex: "the camera should also show the target of the fleet. it
  // looks strange when it ... watches something else"): the camera stands on the line through both. Without a target it is behind the
  // way the fleet flies. to: the point looked at; gives back { yaw, sure }, sure 0..1: less when the two are on top of each other
  function behind(p, a, target, far, to) {
    dir.set(Math.cos(a), 0, Math.sin(a)); let sure = 1, l = 1e9;
    if (target) { t2.subVectors(target, p); l = Math.hypot(t2.x, t2.z); sure = clamp((l - 3) / 12, 0, 1); if (l > 0.5) dir.copy(t2).divideScalar(l); dir.y = clamp(dir.y, -0.7, 0.7); }
    to.copy(p).addScaledVector(dir, Math.min(far * room() * FOLLOW.ahead, l * 0.5)); return { yaw: Math.atan2(-dir.z, -dir.x), sure };
  }
  // how far to the side the camera may stand so that both still fit: upright the picture is narrow
  const aside = () => { const { width: w, height: h } = size(); return Math.min(0.5, Math.atan(Math.tan(cam.fov * Math.PI / 360) * w / Math.max(1, h)) * 0.75); };
  const alive = (p, all) => !all.length || all.some((q) => q.pos === p);   // a fleet's place is the same object for as long as it is there
  function chase(dt) {
    const all = world.fleets(); let f = all.find((q) => q.fid === F.fid);
    if (!f && (F.gone = (F.gone ?? 0) + dt) < MOURN) { look.lerp(last, soft(dt, 3)); return true; }   // it blows up: you see that first (Phex: "that must explode!")
    if (!f) {   // then the nearest of its group, else of its side
      const by = (list) => list.reduce((a, q) => (!a || q.pos.distanceTo(last) < a.pos.distanceTo(last) ? q : a), null), own = all.filter((q) => q.team === F.team);
      f = by(own.filter((q) => q.group === F.group && F.group != null)) ?? by(own); if (!f) { follow(null); return false; }
      F.fid = f.fid; F.group = f.group; F.t = F.gone = 0; F.prey = null;
    }
    F.t += dt; last.copy(f.pos); const k = Math.min(1, F.t / 1.6), rate = 1 + 5 * ease(k);   // it sets off gently
    t1.copy(f.pos); if (!F.prey || !alive(F.prey, all)) F.prey = f.target;   // it stays with one target: the picture does not swing to and fro
    if (!F.own) { const q = behind(f.pos, f.a, F.prey, view.dist * ease(k), t1); view.yaw += wrap(q.yaw + aside() * 0.35 - view.yaw) * soft(dt, 1.3 * k * q.sure); }
    look.lerp(t1, soft(dt, rate)); beside(f.pos, ease(k)); return true;
  }
  // its target goes round it faster than the camera turns: the point looked at lies far to the side then, and in an upright picture the fleet
  // you follow would slip out. It gives way so far that the fleet stays inside
  function beside(p, k) {
    const { width: w, height: h } = size(), c = Math.cos(view.yaw), s = Math.sin(view.yaw), dx = look.x - p.x, dz = look.z - p.z, off = dz * c - dx * s;
    const deep = Math.max(1, view.dist * room() + (dx * c + dz * s) * Math.cos(view.pitch)), most = Math.tan(cam.fov * Math.PI / 360) * w / Math.max(1, h) * deep * 0.8, over = (off - clamp(off, -most, most)) * k;
    look.x += s * over; look.z -= c * over;
  }

  // ---------- the shots, while nobody steers ----------
  // how far away that part of the fleets is in the picture, whichever way it is held
  function fit(part, least = 30) {
    const { width: w, height: h } = size(), far = world.fleets().map((f) => f.pos.distanceTo(mid)).sort((a, b) => a - b), r = far.length ? far[Math.floor((far.length - 1) * part)] + 5 : 0;
    return Math.max(least, r / (Math.tan(cam.fov * Math.PI / 360) * Math.min(1, w / Math.max(1, h)) * room() * 0.86));
  }
  const spot = V();   // the leading fleet of a group, or up to that far towards the others behind it: the camera shows this one and its target
  function near(b, f, back) { if (!f) { spot.copy(b.pos); return; } t2.subVectors(b.pos, f.pos); const l = t2.length(); spot.copy(f.pos).addScaledVector(t2, l > 0.1 ? Math.min(back, l) / l : 0); }
  // the target a shot began with is its target to the end (Phex, 2026-12-27: "camera angles are often strange"): with another one the picture would swing round
  const prey = (q, f) => (q.prey ??= f?.target ?? null);
  // a shot of a fleet or a group at `at0` and its target: along the line through both, a little aside (-1..1). The line is taken softly, both move
  function aim(q, p, at0, a, target, far, off) {
    const w = behind(at0, a, target, far, t1), dt = Math.max(0, shot.t - (q.was ?? shot.t)); if (q.line == null) { q.line = w.yaw; q.ahead = t1.clone().sub(at0); }
    // they pass each other: it steps back until the slow turn is done, so both stay in the picture without a swing
    q.back = (q.back ?? 0) + (clamp((Math.abs(wrap(w.yaw - q.line) - q.side * off * aside()) / aside() - 0.8) * 0.8, 0, 1.6) - (q.back ?? 0)) * soft(dt, 2.2);
    q.line += wrap(w.yaw - q.line) * soft(dt, w.sure); q.ahead.lerp(t2.subVectors(t1, at0), soft(dt, 1.2)); q.was = shot.t;
    p.look.copy(at0).add(q.ahead); p.yaw = q.line + q.side * off * aside(); p.dist = far * (1 + 0.9 * q.back);
  }
  // Where there is something to see (Phex, 2026-12-26, on giant battles: "the cinematic view needs to pick better targets"): an enemy close
  // by, more of them round it, ships being lost, a dome, lightning or beams, a mothership; not one shown just now, rather one near than far
  const POWER = { guard: 1.1, burst: 1.1, pierce: 0.8, jam: 0.7, shift: 0.3 };
  function action(list, like = () => 1) {
    const all = world.fleets(), first = [];
    for (const f of list) { if (!f.target) continue; const gap = f.pos.distanceTo(f.target), w = (0.12 + 1 / (1 + (gap / CLOSE) ** 3)) * (1 + Math.min(2.5, f.heat) * 0.5 + (POWER[f.flag] ?? 0) * 0.6 + (f.beams ? 0.4 : 0) + (f.lead ? 0.4 : 0)) * like(f) * (shown.includes(f.fid) ? 0.25 : 1) / (1 + f.pos.distanceTo(look) / 260); if (w > 0) first.push({ f, w }); }
    first.sort((a, b) => b.w - a.w); first.length = Math.min(first.length, 48);   // only the best are looked at closer: there may be 1,200
    for (const q of first) { let foes = 0, mates = 0, least = 1e9; for (const o of all) { if (o === q.f) continue; const d = o.pos.distanceTo(q.f.pos), foe = o.team !== q.f.team; if (foe) least = Math.min(least, d); if (d < CLOSE) { if (foe) foes++; else mates++; } } q.w *= (0.15 + 1.5 / (1 + (least / 20) ** 2)) * (1 + Math.min(5, foes) * 0.3 + Math.min(4, mates) * 0.08); }
    return best(first, (q) => q.w)?.f ?? null;
  }
  const led = () => { const by = new Map(world.fleets().map((f) => [f.fid, f])); return world.groups().map((b) => ({ b, f: by.get(b.fid) })).filter((q) => q.f); };
  const close = (d) => d / room() ** 0.6;   // near a fleet an upright picture needs less room than one of all of them
  const either = () => (Math.random() < 0.5 ? 1 : -1);
  const SHOTS = {   // s: seconds, from when the camera is there (Phex, 2026-12-27: "how long it focus needs a bit time")
    // all of it, turning slowly and coming closer
    wide: { s: 9, pick: () => ({ far: fit(0.6) }), at: (q, u, p) => { p.look.copy(mid); p.yaw = home.yaw - 0.25 + u * 0.5; p.pitch = clamp(home.pitch + 0.12 - u * 0.14, 0.2, 1); p.dist = q.far * (1.04 - 0.18 * u); } },
    // along a group, low, up to the fleet that leads it, behind it the one that shoots at
    along: { s: 10, pick: () => { const l = led(), f = action(l.map((q) => q.f)); return f && { gid: l.find((q) => q.f === f).b.id, side: either() }; },
      at: (q, u, p) => { const b = world.groups().find((g) => g.id === q.gid); if (!b) return false; const f = world.fleets().find((o) => o.fid === b.fid); near(b, f, 6 * (1 - u)); aim(q, p, spot, b.a, prey(q, f), close((14 + b.r * 0.2) * wide(f)), u - 0.5); p.pitch = 0.2 + 0.08 * u; } },
    // close behind a group on its way to the enemy
    attack: { s: 9, pick: () => { const l = led().filter((q) => q.b.out), f = action(l.map((q) => q.f)); return f && { gid: l.find((q) => q.f === f).b.id, side: either() }; },
      at: (q, u, p) => { const b = world.groups().find((g) => g.id === q.gid); if (!b) return false; const f = world.fleets().find((o) => o.fid === b.fid); near(b, f, 3); aim(q, p, spot, b.a, prey(q, f), close((16 + b.r * 0.2) * wide(f)), 0.7 - 0.9 * u); p.pitch = 0.26; } },
    // where the most ships blow up, best a flagship's fleet, and whom it shoots at
    fire: { s: 9, pick: () => { const f = action(world.fleets().filter((q) => q.heat > 0.4), (q) => q.heat * (q.flag ? 1.6 : 1)); return f && { fid: f.fid, spot: f.pos.clone(), side: either() }; },
      at: (q, u, p) => { const f = world.fleets().find((o) => o.fid === q.fid); if (f) q.spot.copy(f.pos); aim(q, p, q.spot, f?.a ?? q.head ?? 0, prey(q, f), close((17 - 3 * u) * wide(f)), 0.9 * u - 0.4); if (f) q.head = f.a; p.pitch = 0.3 - 0.06 * u; } },
    // a flagship at work: under its dome, along its lightning or its beams, low and close
    power: { s: 9, pick: () => { const f = action(world.fleets().filter((q) => q.beams || POWER[q.flag] > 0.5), (q) => 0.3 + (POWER[q.flag] ?? 0) + (q.beams ? 0.5 : 0)); return f && { fid: f.fid, spot: f.pos.clone(), side: either() }; },
      at: (q, u, p) => { const f = world.fleets().find((o) => o.fid === q.fid); if (f) q.spot.copy(f.pos); aim(q, p, q.spot, f?.a ?? q.head ?? 0, prey(q, f), close((14 - 2 * u) * wide(f)), 1 - 1.5 * u); if (f) q.head = f.a; p.pitch = 0.14 + 0.12 * u; } },
    // a flagship goes down: there before it breaks in two, and round it until the smoke is out
    down: { s: 6, pick: () => { const d = lost(); return d && { fall: d, spot: d.p.clone(), s: d.left + 2.4, yaw: view.yaw, side: either() }; },
      at: (q, u, p) => { if (world.falls().includes(q.fall)) q.spot.copy(q.fall.p); p.look.copy(q.spot); p.yaw = q.yaw + q.side * (0.2 + 0.6 * u); p.pitch = 0.22 + 0.06 * u; p.dist = close(q.fall.lead ? 24 : 13) * (1 + 0.2 * u); } },
    // the monster or the mothership from below
    big: { s: 9, pick: () => (world.big() ? { yaw: view.yaw } : null), at: (q, u, p) => { p.look.set(0, 0, 0); p.yaw = q.yaw + 0.3 + u * 0.7; p.pitch = 0.1 + 0.16 * u; p.dist = world.big() * (1.5 - 0.2 * u); } },
  };
  // ---------- camera samples (shots.js) ----------
  // what a sample is as seen from: the fleet and its line to the one it shoots at, or the middle of the battle; and how large that is
  const tall = () => room() ** 0.6;   // upright: as in close()
  function based(kind, f) {
    if (kind === 'wide') return { p: mid, line: home.yaw, size: fit(0.6), tall: 1 };
    return f && { p: f.pos, line: behind(f.pos, f.a, f.target, 0, t1).yaw, size: wide(f), tall: tall() };
  }
  function record(kind, fid) {
    const q = based(kind, world.fleets().find((f) => f.fid === fid)); if (!q) return null; const o = turn2(look.clone().sub(q.p), -q.line);
    return cleanView({ yaw: wrap(view.yaw - q.line), pitch: view.pitch, dist: view.dist * q.tall / q.size, at: (kind === 'wide' ? o.divideScalar(q.size) : o).toArray() });
  }
  function turn2(v, a) { turn(v, a); return v; }
  function own(q, u, p) {
    const { a, b, kind } = q.own, k = ease(u), mix = (x, y) => x + (y - x) * k, s = q.side ?? 1; let base;
    if (kind === 'wide') base = based(kind);
    else {
      const f = world.fleets().find((o) => o.fid === q.fid); if (f) { q.spot.copy(f.pos); q.head = f.a; q.lead = f; }
      const w = behind(q.spot, q.head ?? 0, prey(q, f), 0, t1), dt = Math.max(0, shot.t - (q.was ?? shot.t)); q.line ??= w.yaw; q.was = shot.t;
      const off = Math.abs(wrap(w.yaw - q.line)); q.back = (q.back ?? 0) + (clamp((off - 0.35) * 1.2, 0, 1.2) - (q.back ?? 0)) * soft(dt, 2.2); q.line += wrap(w.yaw - q.line) * soft(dt, w.sure);   // softly, as in aim()
      base = { p: q.spot, line: q.line, size: wide(q.lead), tall: tall() };
    }
    const part = kind === 'wide' ? base.size : 1; p.look.set(mix(a.at[0], b.at[0]), mix(a.at[1], b.at[1]), mix(a.at[2], b.at[2]) * s).multiplyScalar(part); turn(p.look, base.line); p.look.add(base.p);
    p.yaw = base.line + (a.yaw + wrap(b.yaw - a.yaw) * k) * s; p.pitch = mix(a.pitch, b.pitch); p.dist = a.dist * (b.dist / a.dist) ** k * base.size / base.tall * (1 + (q.back ?? 0)); return true;
  }
  const run = (q, u) => (q.own ? own(q, u, pose) : SHOTS[q.name].at(q, u, pose));
  const using = (kind) => { const l = samples.filter((q) => q.kind === kind); if (!l.length) return null; const n = (turns[kind] ?? -1) + 1; turns[kind] = n; return l[n % l.length]; };   // one after the other
  const turns = {}, fleetOfShot = (q) => q.fid ?? world.groups().find((b) => b.id === q.gid)?.fid ?? null;
  const asShot = (sample, fid) => { const f = world.fleets().find((q) => q.fid === fid); return sample.kind !== 'wide' && !f ? null : { name: sample.kind, own: sample, fid: sample.kind === 'wide' ? null : fid, spot: f?.pos.clone() ?? V(), side: 1, t: 0, s: sample.s }; };
  function peek(sample, u, fid) {
    const q = asShot(sample, fid); if (!q) return false; touched(); shot = q; run(q, u); look.copy(pose.look); Object.assign(view, { yaw: pose.yaw, pitch: pose.pitch, dist: pose.dist }); flat = false; tilt = null; free(); return true;
  }
  function play(sample, fid, done = () => {}) {
    const q = asShot(sample, fid); if (!q) return false; touched(); if (F) free(); flat = false; tilt = null; mode = 'cinema'; shot = Object.assign(q, { done, fly: 0.5, len: 0.5 + sample.s });
    from = { look: look.clone(), yaw: view.yaw, pitch: view.pitch, dist: view.dist }; return true;
  }
  function played() { const { done } = shot; free(); done(); }
  function fits(kind) {
    if (kind === 'wide') return null; const all = world.fleets(), q = SHOTS[kind].pick(), id = (q && fleetOfShot(q)) ?? all.filter((f) => f.target)[Math.floor(Math.random() * all.filter((f) => f.target).length)]?.fid ?? all[0]?.fid ?? null;
    if (id != null) { shown.push(id); if (shown.length > 6) shown.shift(); } return id;
  }

  const best = (list, worth) => list.reduce((a, q) => (!a || worth(q) * (0.7 + Math.random() * 0.6) > a.w ? { q, w: worth(q) } : a), null)?.q ?? null;
  const lost = (far = 1e9) => world.falls().filter((d) => d.age < SOON && (d.lead || d.p.distanceTo(look) < far)).reduce((a, d) => { const w = (d.lead ? 5 : 1) / (1 + d.p.distanceTo(look) / 60); return !a || w > a.w ? { d, w } : a; }, null)?.d ?? null;
  const pose = { look: V(), yaw: 0, pitch: 0, dist: 0 };
  // how many other fleets stand between the camera and what a shot shows, or right before the camera
  function hidden(p, but) {
    const d = p.dist * room(); t1.set(Math.cos(p.yaw) * Math.cos(p.pitch), Math.sin(p.pitch), Math.sin(p.yaw) * Math.cos(p.pitch)); let n = 0;
    for (const f of world.fleets()) { if (f.fid === but) continue; t2.subVectors(f.pos, p.look); const l = t2.dot(t1); if (l > 3 && l < d + 6 && t2.addScaledVector(t1, -l).length() < 5) n++; } return n;
  }
  function seen(sample) {
    if (sample.kind === 'wide') return { of: 0, free: 0 }; const all = world.fleets().filter((f) => f.target).slice(0, 12), was = shot; let free = 0;
    for (const f of all) { let n = 0; for (const u of [0, 0.5, 1]) { const q = asShot(sample, f.fid); shot = q; if (run(q, u) !== false) n += hidden(pose, f.fid); } if (!n) free++; }
    shot = was; return { of: all.length, free };
  }
  const HIGHER = 0.24;   // from which side, and how high: where the fewest are in the way
  function clear(to) {
    let best = null; for (const up of shot.own ? [0] : [0, HIGHER]) for (const side of [shot.side, -shot.side]) { const q = { ...shot, side, t: 0 }, was = shot; shot = q; const ok = run(q, 0.5); shot = was; if (ok === false) return; pose.pitch += up; const n = hidden(pose, to) + up; if (!best || n < best.n - 0.5) best = { n, side, up }; }
    shot.side = best.side; shot.up = best.up;
  }
  const show = (u) => { const ok = run(shot, u); if (shot.up) pose.pitch += shot.up; return ok; };
  function next(kind = null) {
    // all of it first and after every fifth; else a flagship going down, else the kind not seen for longest that has something to show, fire before the rest
    const turnOf = (n) => { const i = tried.lastIndexOf(n); return i < 0 ? 99 : tried.length - i; };
    const names = kind ? [kind] : !tried.length || turnOf('wide') > 5 ? ['wide'] : [...(tried.at(-1) === 'down' ? [] : ['down']), ...['fire', 'power', 'attack', 'big', 'along'].filter((n) => n !== tried.at(-1)).sort((a, b) => turnOf(b) - turnOf(a))];
    for (const n of [...names, 'wide']) { const q = SHOTS[n].pick(); if (!q) continue; shot = { name: n, t: 0, s: SHOTS[n].s, ...q }; tried.push(n); if (tried.length > 12) tried.shift(); break; }
    const to = fleetOfShot(shot), mine = shot.name === 'down' || shot.name === 'big' ? null : using(shot.name);
    if (mine) { const q = asShot(mine, to); if (q) shot = Object.assign(q, { side: either() }); }   // one of the samples: also mirrored, with the enemy on the other side (choice)
    if (to != null) { shown.push(to); if (shown.length > 6) shown.shift(); }
    from = { look: look.clone(), yaw: view.yaw, pitch: view.pitch, dist: view.dist }; if (shot.side && to != null) clear(to); show(0); shot.fly = clamp(1.4 + pose.look.distanceTo(look) / 70, ...FLY); shot.len = shot.name === 'down' ? shot.s : shot.fly + shot.s;
  }
  function cinema(dt, spin) {
    if (shot?.done && shot.t >= shot.len) { played(); return; }
    if (!shot || shot.t >= shot.len) next();
    else if (!shot.done && shot.name !== 'down' && shot.gone == null && shot.t > shot.fly + RUSH && tried.at(-2) !== 'down' && lost(shot.name === 'wide' ? 1e9 : 110)) next('down');   // not one after every other
    shot.t += dt; from.yaw += spin * dt; turn(from.look, spin * dt); for (const w of ['yaw', 'line', 'head']) if (shot[w] != null) shot[w] += spin * dt; if (shot.spot) turn(shot.spot, spin * dt); if (shot.ahead) turn(shot.ahead, spin * dt);
    // the fleet it shows is beaten: the picture stays where it is until that has blown up
    if (shot.gone == null && shot.on != null && !world.fleets().some((f) => f.fid === shot.on)) shot.gone = 0;
    if (shot.gone != null) { shot.gone += dt; pose.yaw += spin * dt; turn(pose.look, spin * dt); if (shot.gone > MOURN) { if (shot.done) { played(); return; } next(); } }
    else shot.on = fleetOfShot(shot);
    if (shot.gone == null && show(shot.own ? clamp((shot.t - shot.fly) / shot.s, 0, 1) : Math.min(1, shot.t / shot.len)) === false) { next(); show(0); }
    const k = ease(Math.min(1, shot.t / shot.fly));   // from where it was to the shot, which runs already
    look.lerpVectors(from.look, pose.look, k); view.pitch = from.pitch + (pose.pitch - from.pitch) * k; view.dist = view.want = from.dist * (pose.dist / from.dist) ** k; view.yaw = from.yaw + wrap(pose.yaw - from.yaw) * k;
  }

  const timed = () => mode === 'free' && style === 'free' && !resting && mark == null && c.auto && !still();
  const c = {
    view, look, auto: true, get mode() { return mode; }, get style() { return mode === 'free' ? style : mode; }, get left() { return timed() && !fingers ? Math.max(0, IDLE - idle) : null; }, get target() { return (mode === 'follow' ? F.prey : mode === 'cinema' ? shot?.prey : world.fleets().find((f) => f.fid === mark)?.target) ?? null; }, get flat() { return flat; }, get fid() { return F?.fid ?? null; }, get shot() { return shot?.name ?? null; }, get subject() { return mode === 'follow' ? F.fid : mode === 'cinema' && shot && shot.t > shot.fly ? shot.fid ?? world.groups().find((b) => b.id === shot.gid)?.fid ?? null : null; }, get idle() { return idle; }, set idle(v) { idle = v; },
    get samples() { return samples; }, set samples(v) { samples = v; }, get sample() { return shot?.own ?? null; }, get mark() { return mark; }, set mark(v) { mark = v; }, record, peek, play, fits, seen,
    start(o) { mark = null; home = { ...o }; Object.assign(view, o, { dist: o.want, drift: 1 }); mode = 'free'; F = shot = from = tilt = depth = null; tried = []; shown = []; resting = false; fingers = 0; first = true; idle = IDLE - 2; off.set(0, 0, 0); offTo.set(0, 0, 0); flat = style === 'flat'; if (flat) view.pitch = TOP; },
    move(dt, k = 1, spin = 0) {
      world.middle(t1); if (first) mid.copy(t1); else mid.lerp(t1, soft(dt, 1.5)); first = false;
      home.yaw += spin * dt; view.yaw += spin * dt;   // along with the battle: the sides stay where they are on the screen, the sky goes by
      if (k >= 1 && !fingers) idle += dt;
      if (resting && view.drift && world.fleets().length) { view.want = fit(1, 17) * 0.75; if (!flat && !still()) view.yaw += dt * 0.05; }
      if (timed() && !fingers && idle > IDLE && k >= 1) { mode = 'cinema'; shot = null; tilt = null; }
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
    rest(on) { resting = on; if (on) { free(); flat = style === 'flat'; offTo.set(0, 0, 0); view.drift = 1; tilt = { pitch: flat ? TOP : 0.36 }; } },
    orbit, pan, zoom, twist, tilt: lean, dive, follow, setStyle, pick: (x, y) => pick(x, y)?.fid ?? null, spot: (x, y) => at(x, y, deepAt(x, y), V()), onScreen,
  };
  return c;
}
