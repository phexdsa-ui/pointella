// How a won battle of the simulator ends in 3D (docs/lms/battles.md, "The win screen"; Phex, 2026-12-28: "the ships in the win screen look
// boring. need some pep up", then of three mocks "I would like ... A ending in C"): the winners fly out of the sun, past you, and the
// camera ends beside the flagship that beat the most ships, the hero. It stays there and goes round slowly; your fingers turn and zoom.
//
//   const v = createVictory({ cam, view, put, engines, streak, dust, sun, best, still })
//     cam: the camera; view: the fight camera's { yaw, pitch, want }, what the fingers changed there turns this one
//     put(k, at, dir, roll, len, wash, fine), engines(k, at, dir, len, push), streak(from, to, width, life), dust(at): draw one of each in the side's colour
//     sun: the way to the sun; best() -> { x, y }: half of what is free of the result, as tangents (fight-3d.js); still: no flight, only the hero
//   v.start({ hero, box, ships, ms, flags, squads })   numbers of the ships to draw: the hero and how wide and high it is for its length, how its own ships look { k, len, n }, the
//                                                  mothership or null, up to 6 more flagships, up to 13 squads { k, len, n }
//   v.frame(dt, t)    draws a moment and puts the camera there; t: the fight's clock
//   v.key             0..1: how much light comes from the camera's side instead of from the sun behind them
//   v.arrived         it is beside the hero: time for its name
//   v.hero, .way, .eye   where the hero is, where it heads and where the camera is; .long, .wide: its size (tests)
import * as THREE from 'three';

export const FLIGHT = Object.freeze({ come: 5, turn: 3.4 });   // seconds: they come out of the sun; on to the hero
export const MOST = Object.freeze({ flags: 6, squads: 13, squad: 9 });
const SPEED = 14, HERO = 11, FLAG = 7, SHIP = 1.25, MS = 22, EACH = 0.08, UP = new THREE.Vector3(0, 1, 0);
// Where they fly, from the hero: across, up, behind it. Squads far enough from it that nothing crosses the last picture
const SQUADS = [[-15, 4.5, -23], [13, -4.5, -21], [-6, -5.5, -29], [-22, -3, -39], [24, 8, -37], [-14, 10, -53], [20, -5, -55], [0, 14, -65], [34, 0, -50], [-34, 5, -58], [9, -9, -70], [-25, -8, -74], [28, 13, -78]];
// the camera: where it stands and what it looks at, from the hero, for the first moment, the pass and the end; times how far off the hero must be to fit
const FROM = [-0.8, -0.3, 7], PASS = [-0.54, -0.16, 1.05], END = [-0.58, 0.1, 0.81], LOOK = [[0, 0.05, -0.3], [0.16, 0.09, -0.57], [0, 0, 0]];
const ease = (k) => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const wedge = (n, dx, dz, dy = 0) => Array.from({ length: n }, (_, i) => { const r = Math.ceil((i + 1) / 2), s = i % 2 ? 1 : -1; return [s * r * dx, -r * dy, -r * dz]; });

export function createVictory({ cam, view, put, engines, streak, dust, sun, best, still = false }) {
  const V = () => new THREE.Vector3(), d = V(), side = V(), hero = V(), at = V(), eye = V(), look = V(), t1 = V(), t2 = V(), last = new Map(); let who = null, t = 0, mark = 0, first = null;
  const spot = ([x, y, z], k, to) => to.copy(hero).addScaledVector(side, x * k).addScaledVector(d, z * k).add(t1.set(0, y * k, 0));
  function ship(key, k, x, y, z, len, { push = 1, wash = 0.1, roll = 0, trail = 0, fine = false } = {}, clock = 0) {
    at.copy(hero).addScaledVector(side, x).addScaledVector(d, z); at.y += y + Math.sin(clock * 0.8 + key * 1.7) * 0.02 * len; put(k, at, d, roll + Math.sin(clock * 0.6 + key) * 0.04, len, wash, fine); engines(k, at, d, len, push);
    if (trail && mark <= 0) { const was = last.get(key); if (was) { streak(was, at, trail, 1.6); was.copy(at); } else last.set(key, at.clone()); }
  }
  function draw(dt, clock) {
    hero.addScaledVector(d, SPEED * dt); mark -= dt; const flags = wedge(who.flags.length, 6.2, 7, 0.5), roll = -0.16 * ease((t - FLIGHT.come) / FLIGHT.turn); let n = 1;
    ship(0, who.hero, 0, 0, 0, HERO, { push: 1.2, trail: 0.5, wash: 0.02, fine: true, roll }, clock);
    for (const [x, y, z] of wedge(who.ships.n, 4.6, 3.2)) ship(n++, who.ships.k, x, y - 1.6, z - 1, who.ships.len * SHIP, { push: 1.3, trail: 0.14, wash: 0.2, fine: true, roll }, clock);
    if (who.ms != null) ship(n, who.ms, 1, 9.5, -45, MS, { trail: 0.9, wash: 0.03, fine: true }, clock); n++;
    flags.forEach(([x, y, z], i) => ship(n++, who.flags[i], x, y, z - 5, FLAG, { push: 1.2, trail: 0.42, fine: true, roll: 0.12 * Math.sign(x) }, clock));
    who.squads.forEach((q, i) => { const [gx, gy, gz] = SQUADS[i]; for (const [x, y, z] of [[0, 0, 0], ...wedge(q.n - 1, 2.5, 2.4)]) ship(n++, q.k, gx + x, gy + y, gz + z, q.len * SHIP, { push: 1.3, trail: 0.13, wash: 0.25, roll: 0.12 }, clock); });
    if (mark <= 0) mark = EACH; for (let m = dt * 30; m > Math.random(); m--) dust(t2.copy(cam.position).addScaledVector(d, -20 - Math.random() * 60).addScaledVector(side, (Math.random() - 0.5) * 60).add(t1.set(0, (Math.random() - 0.5) * 40, 0)));
  }
  function camera(dt) {
    const f = best(), [w, h] = who.box, wide = HERO * (0.58 + 0.81 * w) / 2, far = Math.max(wide / (0.86 * f.x), HERO * h / 2 / (0.8 * f.y)) + wide * 0.7, a = 1 - Math.max(0, 1 - t / (FLIGHT.come + 1)) ** 3, b = ease((t - FLIGHT.come) / FLIGHT.turn), mix = (p, q, r) => p.map((v, i) => { const w = v + (q[i] - v) * a; return w + (r[i] - w) * b; });
    spot(mix(FROM, PASS, END), far, eye); spot(mix(...LOOK), far, look);
    // your fingers, and by itself a slow swing beside the hero
    const turn = view.yaw - first.yaw + Math.sin(Math.max(0, t - FLIGHT.come - FLIGHT.turn) * 0.16) * 0.22, up = view.pitch - first.pitch, zoom = Math.max(0.5, Math.min(3, view.want / first.want));
    t2.subVectors(eye, look); const l = t2.length() * zoom, yaw = Math.atan2(t2.z, t2.x) + turn, pitch = Math.max(-1.3, Math.min(1.3, Math.asin(t2.y / t2.length()) + up));
    cam.position.set(Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch), Math.sin(yaw) * Math.cos(pitch)).multiplyScalar(l).add(look); cam.up.copy(UP); cam.lookAt(look); cam.updateMatrixWorld(); v.key = b;
  }
  const v = {
    key: 0, hero, way: d, long: HERO, eye: cam.position, get wide() { return HERO * who.box[0]; }, get arrived() { return !!who && t >= FLIGHT.come + FLIGHT.turn * 0.75; },
    start(o) {
      who = o; t = still ? FLIGHT.come + FLIGHT.turn : 0; mark = 0; last.clear(); first = { yaw: view.yaw, pitch: view.pitch, want: view.want };
      // against the sun: as they pass, the camera looks right into it
      const s = sun(), way = Math.atan2(s.z, s.x) + Math.PI - 0.36; d.set(Math.cos(way), 0.03, Math.sin(way)).normalize(); side.set(d.z, 0, -d.x).normalize(); hero.set(0, 45, 0);
    },
    frame(dt, clock) { t += dt; draw(dt, clock); camera(dt); },
  };
  return v;
}
