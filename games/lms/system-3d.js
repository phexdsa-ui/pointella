// Last Man Standing: the star system you are in, in 3D (docs/lms/system-3d.md; Phex: "the map stays 2D from usability. 3D is for viewing it. also in
// game"). It shows the running game, live: the star, worlds, belts and comet where the rules have them (system-space.js), the sky behind (sky-dome.js),
// and every mothership, fleet, building, convoy, pirate, monster and whale where it is now. Nothing here changes the game. Loaded with three.js
// only when someone looks.
//
//   const s3 = createSystem3d({ canvas, host, fleetOf, also })   throws without WebGL2. fleetOf(pid): the ships that player picked; also: more fingers (map-view.js)
//   s3.show(g, me, from)       that game from now on, me: whose; from: { x, y, span }: what the map shows, the flight in starts there
//   s3.frame(dt, g, events)    every frame; dt: seconds; events: what happened (g.events)
//   s3.follow(id)              the camera goes along with that one; null: no more. s3.home() your mothership, s3.whole() all of it
//   s3.pick(x, y)              the id of what is there on the screen (CSS px), or null
//   s3.items                   [{ id, kind, at, len, team, name, own, px, sx, sy, seen }] all that can be followed: kind 'ms', 'fleet', 'guard', 'struct', 'convoy',
//                              'pirate', 'monster', 'whale', 'fight', 'place', 'world'; seen: on the screen and no world before it
//   s3.look(x, y, z)           flies there, z: px a map unit takes, as the flat map's camera has it; s3.spot: { x, y, z } looked at now
//   s3.lens                    the flat map's sums in this picture, for view.js (view.lens): at(x, y, h) on the screen, ground(sx, sy) the floor there, px(x, y) a
//                              unit's px, tap(sx, sy) what a tap means, hidden(x, y), bodyR(k), ring(...) and line(...): dots on the floor, given anew every frame
//   s3.play                    { selected, ghost }: your game: the picked fleets (Set), where a teleport would land ({ x, y }); null: only looking, a tap follows
//   s3.race                    the race for everybody (race-live.js), or null
//   s3.stage, s3.view (map-view.js), s3.state { ships, models, boxes, dots, flashes, following }
import * as THREE from 'three';
import { createStage } from '../../src/engine/stage.js';
import { createMapView } from '../../src/engine/map-view.js';
import { BEASTS } from '../../src/beasts/beasts.js';
import { createShipModels } from './ship-models.js';
import { createSpace } from './system-space.js';
import { R as WIDE, designOf } from './system-design.js';
import { SUNS, skyFor } from './system-looks.js';
import { WING } from './race-live.js';
import { beastModel, buildModel, dartOf, flagshipOf, fleetShipOf, rimShip, shipOf } from './ship-art.js';
import { formation } from './looks.js';
import { MONSTERS, RULES, TEAMS, effectNow } from './rules.js';
import { MONSTER_COLOUR } from './monsters.js';
import { FX_SIZE } from './monster-fx.js';
import { AERIE_DIR, AERIE_MODEL } from './aerie-art.js';
import { KIND_COLOUR, faceOf } from './build-view.js';
import { kOf } from './build.js';
import { RES_COLOUR } from './eco-view.js';
import { whaleAt, whalesOf } from './whales.js';
import { fightsOf, shotAt, sidesOf } from './fights.js';
import { hallSpot } from './hall.js';
import { fairDots, fairSpot } from './fair-art.js';
import { FAIRS } from './fairs.js';
import { dotColour } from './struct-art.js';
import { ESCORT, guardName } from './guard.js';
import { GUARD_FLEET } from './guard-view.js';
import { H } from '../../src/core/paint2d.js';

const SIZE = 10, TAU = Math.PI * 2, DOTS = 14000;   // SIZE: the system's radius in the picture
// how long each is, in the map's units, and how many px at least: from far away it is drawn larger, or nobody would see it (choices)
const LONG = Object.freeze({ ms: [190, 26], flag: [40, 15], ship: [12, 0], convoy: [64, 9], pirate: [92, 13], struct: [0, 13], monster: [0, 22], whale: [0, 12], kin: [58, 6] });
const NEAR = 15;   // px a fleet's formation is wide before each of its ships is drawn
const HIGH = 46;   // how high fleets fly over the map's floor
const WHITE = new THREE.Color(1, 1, 1), BLUE = new THREE.Color(0.25, 0.55, 1), GOLD = new THREE.Color(1, 0.8, 0.38), FIRE = new THREE.Color(1, 0.5, 0.16), GREY = new THREE.Color(0.4, 0.44, 0.55);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function createSystem3d({ canvas, host, fleetOf = () => null, also = null }) {
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 400), world = new THREE.Group();
  const stage = createStage({ canvas, host, cam, options: { alpha: false }, onSize: (w, h, px) => { space.scale(h * px); dotLook.uScale.value = h * px / (2 * Math.tan(cam.fov * Math.PI / 360)); } });
  const dotLook = { uScale: { value: 600 } }, space = createSpace(world, { unit: SIZE / WIDE });
  stage.scene.add(world); stage.three.setClearColor(0x05070f, 1);
  const lamp = new THREE.PointLight(0xffffff, 3.4, 0, 0), eye = new THREE.DirectionalLight(0xbfd2ff, 1.5); world.add(lamp); stage.scene.add(new THREE.HemisphereLight(0xc9d8ff, 0x4a4468, 2.1), eye, eye.target);
  const ships = createShipModels(world, { shade: space.shade }), COL = TEAMS.map((t) => new THREE.Color(t.color)), of = new Map(), colour = (c) => { if (!of.has(c)) of.set(c, new THREE.Color(c)); return of.get(c); };
  let g = null, me = 0, U = 1, K = 1, T = 0, sys = null, pod = [], following = null, close = null, flashes = [], rise = 0;
  const view = createMapView(canvas, { yaw: 0, pitch: 1.5, nearest: 0.008, farthest: 1.5, low: 0.1, high: 1.52, reach: SIZE, round: () => following !== null, tap: (x, y) => { if (!api.play) follow(pick(x, y)); }, also, flies: () => !api.play });
  const state = { ships: 0, models: 0, boxes: 0, dots: 0, get flashes() { return flashes.length; }, get following() { return following; } };

  // ---- light: one cloud of dots, filled anew every frame
  const geo = new THREE.BufferGeometry(), D = { position: 3, aC: 3, aS: 2 };
  for (const [k, n] of Object.entries(D)) geo.setAttribute(k, new THREE.BufferAttribute(new Float32Array(DOTS * n), n).setUsage(THREE.DynamicDrawUsage));
  const cloud = new THREE.Points(geo, new THREE.ShaderMaterial({ uniforms: dotLook, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'uniform float uScale; attribute vec3 aC; attribute vec2 aS; varying vec3 c; void main() { vec4 m = modelViewMatrix * vec4(position, 1.0); c = aC; gl_Position = projectionMatrix * m; gl_PointSize = clamp(aS.x * uScale / -m.z, aS.y, 260.0); }',
    fragmentShader: 'varying vec3 c; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; gl_FragColor = vec4(c * exp(-d * 2.6) * (1.0 - d * d), 1.0); }' })); cloud.frustumCulled = false; cloud.renderOrder = 5; world.add(cloud);
  const toy = new THREE.Color(); let n = 0; const [P, C, S] = Object.keys(D).map((k) => geo.attributes[k].array);
  function dot(x, y, z, c, k, size, least = 1.6) {   // size: in the picture's units; least: px of the screen
    if (n >= DOTS) return; const i = n * 3; P[i] = x; P[i + 1] = y; P[i + 2] = z; C[i] = c.r * k; C[i + 1] = c.g * k; C[i + 2] = c.b * k; S[n * 2] = size; S[n * 2 + 1] = least * stage.pixels; n++;
  }
  function ring(at, r, count, c, k, { spin = 0, some = null, least = 1.7 } = {}) { for (let i = 0; i < count; i++) { if (some && !some(i / count)) continue; const a = i / count * TAU + spin; dot(at.x + Math.cos(a) * r, at.y, at.z + Math.sin(a) * r, c, k, r * 0.03, least); } }
  function line(a, b, count, c, k, off = 0, size = 0.004) { for (let i = 0; i < count; i++) { const q = (i + off) / count; dot(a.x + (b.x - a.x) * q, a.y + (b.y - a.y) * q, a.z + (b.z - a.z) * q, c, k, size); } }

  // ---- where things are. Every place is in the picture's units, the system's middle is 0
  let balls = [];   // the star and its worlds now: { x, y, r }, map units
  // over a world everything flies in an arc: it never goes through one
  function lift(x, y) { let h = 0; for (const b of balls) { const r = b.r * 1.12 + 40 * K, d = Math.hypot(x - b.x, y - b.y); if (d < r) h = Math.max(h, Math.sqrt(r * r - d * d)); } return h; }
  const spot = (x, y, h = 0) => V(x * U, (h + lift(x, y)) * U, y * U);
  // px one of the picture's units takes at p, and whether a world stands before it
  const eyeAt = V(), t1 = V(), t2 = V(), frustum = new THREE.Frustum(), M4 = new THREE.Matrix4(), bowl = new THREE.Sphere();
  const perAt = (p) => dotLook.uScale.value / stage.pixels / Math.max(0.001, eyeAt.distanceTo(p));
  function hidden(p) { t1.copy(p).sub(eyeAt); const far = t1.length(); t1.divideScalar(far); for (const b of balls) { t2.set(b.x * U - eyeAt.x, -eyeAt.y, b.y * U - eyeAt.z); const along = t2.dot(t1); if (along > 0 && along < far * 0.9999 && t2.lengthSq() - along * along < (b.r * U * 0.96) ** 2) return true; } return false; }

  let items = [];
  // one thing in the picture; null when it is out of it. size: its length in map units
  function item(id, kind, at, size, least, more = {}) {
    const per = perAt(at), len = Math.max(size * U, least / per), shown = frustum.intersectsSphere(bowl.set(at, len)); t1.copy(at).project(viewCam);
    const it = { id, kind, at, len, px: len * per, sx: (t1.x + 1) / 2 * stage.width, sy: (1 - t1.y) / 2 * stage.height, seen: shown && !hidden(at), team: null, name: '', own: false, ...more }; items.push(it); return shown ? it : null;
  }
  const viewCam = cam.clone();   // the camera as the system sees it: the world moves under the real one
  const lodOf = (px) => (px > 90 ? 0 : px > 30 ? 1 : 2), ahead = (a) => V(Math.cos(a), 0, Math.sin(a));
  function ship(k, it, dir, c, { wash = 0, roll = 0, beast = null, at = it.at, len = it.len, px = it.px } = {}) { ships.put(k, px < 5 && !beast ? 'tiny' : lodOf(px), at, dir, roll, len, c, px < 5 && !beast ? 0.8 : wash, beast); state.ships++; if (k < 0) state.boxes++; }

  // ---- what flies turns smoothly, and rises smoothly over a world
  const helms = new Map();
  function helm(id, a, h, dt, quick = 5) { let q = helms.get(id); if (!q) helms.set(id, q = { a, v: 0, h }); const d = wrap(a - q.a); q.v += (Math.max(-3, Math.min(3, d * quick)) - q.v) * Math.min(1, dt * 8); q.a += q.v * dt; q.h += (h - q.h) * Math.min(1, dt * 6); q.seen = T; return q; }

  function motherships(dt) {
    for (const p of g.players) {
      if (p.away) continue; const c = COL[p.team], own = p.id === me, id = `ms${p.id}`, sent = p.fleets.find((f) => f.state === 'move' && Number.isFinite(f.order?.x)), was = helms.get(id)?.to ?? -0.6 + (p.id % 7) * 0.35;
      const q = helm(id, sent ? Math.atan2(sent.order.y - p.y, sent.order.x - p.x) : was, lift(p.x, p.y), dt, 1.4); q.to = sent ? Math.atan2(sent.order.y - p.y, sent.order.x - p.x) : was;
      const at = V(p.x * U, (q.h + Math.sin(T * 0.5 + p.id) * 5) * U, p.y * U), it = item(id, 'ms', at, ...LONG.ms, { team: p.team, pid: p.id, own }); if (!it) continue;
      ship(shipOf(TEAMS[p.team].color, fleetOf(p.id)), it, ahead(q.a), p.defeated ? GREY : c, { wash: p.defeated ? 0.6 : 0, roll: q.v * 0.3 });
      if (!it.seen) continue; const r = it.len * 0.72, far = it.px < 40; ring(at, r, far ? 18 : 40, own ? BLUE : c, own ? 1 : 0.75, { spin: T * 0.12, least: own ? 2.2 : 1.7 }); if (own) ring(at, r * 1.16, far ? 24 : 56, WHITE, 0.4 + 0.3 * Math.sin(T * 2), { spin: -T * 0.1, least: 1.4 });
      if (p.shieldOn) for (let i = 0; i < 150; i++) { const y = H(i * 1.7) * 2 - 1, w = Math.sqrt(1 - y * y), a = i * 2.39996 + T * 0.2; dot(at.x + Math.cos(a) * w * r, at.y + y * r, at.z + Math.sin(a) * w * r, colour('#4fd1ff'), 0.35 + 0.4 * (0.5 + 0.5 * Math.sin(T * 3 + y * 9)), r * 0.035, 1.3); }
      if (p.tpTo) {   // on its way: dots gather where it will stand
        const k = Math.max(0, Math.min(1, 1 - (p.tpTo.at - g.T) / (p.tpTo.from != null ? Math.max(0.1, p.tpTo.at - p.tpTo.from) : RULES.teleportDelay))), to = spot(p.tpTo.x, p.tpTo.y), R1 = Math.max(it.len, LONG.ms[1] / perAt(to));
        for (let i = 0; i < 60; i++) { const a = i * 2.39996 + T * 1.5, d = R1 * (0.5 + 1.6 * (1 - ((k + (i % 6) / 6) % 1))); dot(to.x + Math.cos(a) * d, to.y + (H(i) - 0.5) * d * 0.5, to.z + Math.sin(a) * d, c, 0.3 + 0.7 * k, R1 * 0.04); } ring(to, R1 * 0.8, 36, own ? BLUE : c, 1, { some: (q2) => q2 < k });
      }
    }
  }
  const forms = new Map(), placesOf = (type, count) => { const key = `${type} ${count}`; let q = forms.get(key); if (!q) forms.set(key, q = Array.from({ length: count }, (_, i) => formation(type, i, count))); return q; };
  function fleets(dt) {
    for (const f of g.fleets) {
      if (f.ships <= 0) continue; const p = g.P(f.owner); if (p.away || (f.state === 'home' && !f.battle)) continue;   // at home it is in its mothership (choice)
      const col = TEAMS[p.team].color, c = COL[p.team], own = f.owner === me, id = `f${f.id}`, look = fleetOf(f.owner), q = helm(id, Math.atan2(f.hy, f.hx), HIGH + (f.idx - 2) * 14 + (p.id % 3) * 9 + lift(f.x, f.y), dt), at = V(f.x * U, q.h * U, f.y * U);
      const it = item(id, 'fleet', at, ...LONG.flag, { team: p.team, pid: p.id, idx: f.idx, ships: f.ships, own }), dir = ahead(q.a), side = V(-dir.z, 0, dir.x), wide = 90 * U * perAt(at), roll = q.v * 0.25; if (!it) continue;
      const near = wide > NEAR, lead = f.flag ? flagshipOf(col, f.flag, look) : fleetShipOf(col, f.type, look), hot = f.battle || f.state === 'monster';
      ship(lead, it, dir, c, { wash: 0.15, roll });   // in the middle of its ships (looks.js, formation)
      if (near) {
        const many = Math.min(f.ships, g.capOf(f.type)), k = fleetShipOf(col, f.type, look), size = g.size[f.type] ** -0.6, len = LONG.ship[0] * U * size, px = len * perAt(at), close3 = Math.min(1, size) * 1.4 * U, turn = f.type === 'ward' ? T * 0.05 : 0, cs = Math.cos(turn), sn = Math.sin(turn);
        placesOf(f.type, many).forEach(([lx, ly], i) => { const a = (lx * cs - ly * sn) * close3, b = (lx * sn + ly * cs) * close3, spotOf = t2.copy(at).addScaledVector(dir, a).addScaledVector(side, b); spotOf.y += (((i * 7) % 5 - 2) * 4 + Math.sin(T * 0.9 + i * 1.9) * 2) * U; ship(k, it, dir, c, { wash: 0.38, roll, at: spotOf, len, px }); if (px > 3 && it.seen) dot(spotOf.x - dir.x * len * 0.6, spotOf.y, spotOf.z - dir.z * len * 0.6, c, 0.7, len * 0.3, 1); });
      }
      if (!it.seen) continue;
      dot(at.x - dir.x * it.len * 0.5, at.y, at.z - dir.z * it.len * 0.5, c, 0.8, it.len * (near ? 0.28 : 0.5), 2);
      if (own) { const r = Math.max(it.len * 0.75, near ? 62 * U : 0), on = api.play?.selected.has(f.id); ring(at, r, on ? 34 : 26, BLUE, on ? 1.4 : 0.9, { spin: T * 0.4, least: on ? 5 : 2.4 }); if (on) for (const [k, s] of [[1.2, 7], [1.36, 4.5]]) ring(at, r * k, 4, WHITE, 1.4, { spin: T * 0.4, least: s }); }   // picked: white points at its quarters, as on the flat map
      // its trail, and where yours go
      if (f.state === 'move') for (let i = 1; i < 9; i++) { const d = it.len * (0.5 + i * 0.32); dot(at.x - dir.x * d, at.y, at.z - dir.z * d, c, 0.5 * (1 - i / 9), it.len * 0.12, 1.2); }
      if (own && f.state === 'move' && f.path?.length) { let a = at; for (const w of f.path) { const b = spot(w.x, w.y, HIGH); line(a, b, Math.max(3, Math.min(60, Math.round(a.distanceTo(b) * perAt(at) / 9))), BLUE, 0.6, (T * 1.5) % 1); a = b; } }
      if (f.state === 'mine') { const d = g.eco?.dep(f.dep); if (d) line(spot(d.x, d.y), at, 12, colour(RES_COLOUR[d.kind]), 0.9, (T * 0.9) % 1, 0.006); }
      if (hot) shots.push({ f, at });
    }
  }
  function guards(dt) {   // the Aerie Guard's patrols (guard.js): white and gold in every team, a gold ring
    for (const p of g.guard?.list ?? []) {
      const c = COL[p.team], id = `g${p.n}`, q = helm(id, p.a, HIGH + lift(p.x, p.y), dt, 3), at = V(p.x * U, q.h * U, p.y * U), it = item(id, 'guard', at, ...LONG.ms, { team: p.team, name: guardName(p) }), dir = ahead(q.a), side = V(-dir.z, 0, dir.x); if (!it) continue;
      ship(shipOf(TEAMS[p.team].color, GUARD_FLEET), it, dir, c, { roll: q.v * 0.3 }); const per = perAt(at), near = 90 * U * per > NEAR, m = p.at ? g.M(p.help) : null, b = m?.alive ? spot(m.x, m.y, 40) : null;
      if (it.seen) ring(at, it.len * 0.72, it.px < 40 ? 18 : 40, GOLD, 1, { spin: T * 0.12, least: 2 });
      if (near) for (const e of ESCORT) {   // from far away the patrol is its mothership
        const o = at.clone().addScaledVector(dir, e.x * U).addScaledVector(side, e.y * U), size = RULES.size[e.type] ** -0.6, len = LONG.ship[0] * U * size, k = Math.min(1, size) * 1.4 * U, col = TEAMS[p.team].color, small = { roll: q.v * 0.25, len, px: len * per };
        ship(flagshipOf(col, e.flag, GUARD_FLEET), it, dir, c, { ...small, at: o, len: LONG.flag[0] * U, px: LONG.flag[0] * U * per });
        for (const [x, y] of placesOf(e.type, Math.round(RULES.cap * RULES.size[e.type]))) ship(fleetShipOf(col, e.type, GUARD_FLEET), it, dir, c, { ...small, at: o.clone().addScaledVector(dir, x * k).addScaledVector(side, y * k) });
        if (b) line(o, b, 6, e.type === 'lance' ? colour('#4fd1ff') : c, 1.1, (T * 2.2 + H(e.y)) % 1, 0.006);
      }
      if (b && !near) line(at, b, 8, GOLD, 1.1, (T * 2.2) % 1, 0.006);
    }
  }
  let shots = [];   // the fleets that fight, for fights()
  function fights() {
    const all = shots.length || g.battles.length ? fightsOf(g) : [], where = new Map(shots.map((s) => [s.f.id, s.at]));
    for (const q of all) {
      const at = spot(q.x, q.y, HIGH), it = item(`x${q.key}`, 'fight', at, 260, 30, { own: q.units.some((f) => f.owner === me) || q.ms?.id === me }); if (!it?.seen) continue;
      let from = 0; const beat = 1 + 0.05 * Math.sin(T * 5); for (const s of sidesOf(g, q)) { const to = from + s.k, c = s.team < 0 ? colour(MONSTER_COLOUR[q.m.kind]) : COL[s.team], a = from; ring(at, it.len * 0.5 * beat, 44, c, 1, { some: (k) => k >= a && k < to, least: 2.2 }); from = to; }
      for (const f of q.units) {
        const a = where.get(f.id); if (!a) continue; const w = Math.floor(T * 1.4 + H(f.id) * 5), aim = shotAt(g, q, f, w), b = aim?.f ? where.get(aim.f.id) ?? spot(aim.f.x, aim.f.y, HIGH) : aim?.p ? spot(aim.p.x, aim.p.y) : aim?.m ? spot(aim.m.x, aim.m.y, 40) : null; if (!b) continue;
        const c = COL[g.P(f.owner).team], fx = effectNow(f, g.T), size = it.len * 0.018; if (f.type === 'lance' && fx.on) line(a, b, 26, colour('#4fd1ff'), 1.1, (T * 6) % 1, size * 1.3); else line(a, b, 5, c, 1.2, (T * 2.2 + H(f.id)) % 1, size * 1.6);
        const k = (T * 3 + H(f.id * 3)) % 1; dot(b.x + (H(w * 3 + f.id) - 0.5) * it.len * 0.1, b.y, b.z + (H(w * 5 + f.id) - 0.5) * it.len * 0.1, k < 0.3 ? WHITE : FIRE, 0.7 * (1 - k), it.len * 0.07 * (0.4 + k));
      }
    }
    shots = [];
  }
  function structures() {
    for (const s of g.structs ?? []) {
      const r = kOf(s).r, at = spot(s.x, s.y), c = COL[s.team] ?? BLUE, it = item(`s${s.id}`, 'struct', at, r * 2.12, LONG.struct[1], { team: s.team, what: s.kind }); if (!it) continue;
      if (!s.built) { if (it.seen) ring(at, it.len / 2, 22, colour(KIND_COLOUR[s.kind]), 0.9, { spin: T * 0.6, least: 1.5 }); continue; }
      ship(buildModel(s.kind), it, ahead(faceOf(s, g, T)), c); if (it.seen) ring(at, it.len * 0.56, it.px > 30 ? 30 : 14, c, 0.7, { least: 1.4 });
    }
    for (const h of g.haulers ?? []) {
      const team = h.kind === 'convoy' ? h.team : null, c = COL[team] ?? colour(RES_COLOUR[Object.keys(h.load ?? {})[0]] ?? RES_COLOUR.ore), q = [h.hx ?? 1, h.hy ?? 0], at = spot(h.x, h.y, 30), dir = V(q[0], 0, q[1]), it = item(`h${h.id}`, 'convoy', at, ...LONG.convoy, { team }); if (!it) continue;
      for (let i = 0; i < (team === null ? 1 : 3); i++) { const p = at.clone().addScaledVector(dir, (1 - i) * it.len * 1.2 * (team === null ? 0 : 1)); ship(rimShip('hauler'), it, dir, c, { wash: 0.3, at: p }); if (it.seen) dot(p.x - dir.x * it.len * 0.55, p.y, p.z - dir.z * it.len * 0.55, c, 0.9, it.len * 0.4, 1.6); }
    }
    for (const p of g.pirates ?? []) {
      const at = spot(p.x, p.y, 50), dir = V(p.hx ?? 1, 0, p.hy ?? 0), c = colour('#ff4fa3'), it = item(`p${p.id}`, 'pirate', at, ...LONG.pirate); if (!it) continue; ship(rimShip('raider'), it, dir, c, { wash: 0.3 }); if (!it.seen) continue; ring(at, it.len * 0.65, 16, c, 0.8);
      const o = p.firing != null && (g.haulers.find((h) => h.id === p.firing) ?? g.structs.find((s) => s.id === p.firing)); if (o) line(at, spot(o.x, o.y, 20), 5, c, 1.1, (T * 3) % 1, 0.008);
    }
    if (g.station) { const s = g.station, at = spot(s.x, s.y), it = item('aerie', 'place', at, s.r * 2.1, 20, { team: s.team, what: 'aerie' }); if (it) { ship(buildModel(AERIE_MODEL), it, ahead(AERIE_DIR), COL[s.team] ?? BLUE); if (it.seen) ring(at, it.len * 0.6, 70, COL[s.team] ?? BLUE, 0.7, { spin: T * 0.04 }); } }
    if (g.toy) { const s = fairSpot(g), at = spot(s.x, s.y), it = item('fair', 'place', at, s.r * 2, 34, { what: 'fair', name: g.hub ? FAIRS[g.fair].name : '' }); if (it?.seen) { const k = it.len * 0.5, y = at.y + k * 0.6; fairDots(g.toy, T, (a, b, c, i, size, light) => { const [r, q, v] = dotColour(i); toy.setRGB(r / 255, q / 255, v / 255); dot(at.x + a * k, y + b * k, at.z + c * k, toy, light, k * 0.022 * size, 1.1); }, it.px > 260 ? 1 : it.px > 90 ? 2 : 4); } }
    const r3 = api.race?.solid(g); if (r3) {   // the race for everybody (race-live.js): its course over the floor, the racers with the four that fly along
      for (const [x, y, c, s] of r3.dots) { const p = spot(x, y, HIGH); dot(p.x, p.y, p.z, colour(c), s > 1 ? 1.6 : 1.5, U * 30 * s ** 0.5, s > 1 ? 4.5 : 3.4); }
      for (const l of r3.leaps) ring(spot(l.x, l.y, HIGH), U * 260 * (0.2 + l.k), 30, colour(l.colour), 1 - l.k, { least: 2 });
      for (const o of r3.ships) { const at = spot(o.x, o.y, HIGH), it = item(`r${o.i}`, 'racer', at, 110, 14, { name: o.name, color: o.colour }), dir = ahead(o.dir), side = V(-dir.z, 0, dir.x), c = colour(o.colour), k = dartOf(o.fleet); if (!it) continue;
        for (const [a, b, m] of WING) ship(k, it, dir, c, { wash: 0.5, at: at.clone().addScaledVector(dir, a * it.len * 0.5).addScaledVector(side, b * it.len * 0.5), len: it.len * m, px: it.px * m });
        if (it.seen) ring(at, it.len * 0.8, 18, c, 1.1, { least: 2 }); for (let i = 1; i < 12; i++) { const d = it.len * (0.8 + i * 0.3); dot(at.x - dir.x * d, at.y, at.z - dir.z * d, c, 1.3 * (1 - i / 12), it.len * 0.2, 2.4); } } }
    if (hall) { const s = hallSpot(g), at = spot(s.x, s.y), it = item('hall', 'place', at, s.r * 2, 16, { team: hall.team, what: 'hall', name: `[${hall.tag}]` }); if (it?.seen) { for (let j = 0; j < 5; j++) { const p = at.clone(); p.y += (j - 1) * it.len * 0.12; ring(p, it.len * [0.5, 0.46, 0.36, 0.24, 0.1][j], 44 - j * 7, GOLD, 0.9, { spin: T * 0.08 * (j % 2 ? 1 : -1) }); } } }
  }
  function living(dt) {
    for (const m of g.monsters ?? []) {
      if (!m.alive) continue; const at = spot(m.x, m.y, 40), beast = m.kind, c = colour(MONSTER_COLOUR[m.kind]), long = 140 * FX_SIZE[m.kind], it = item(`m${m.id}`, 'monster', at, long, LONG.monster[1], { name: MONSTERS[m.kind].name, rage: m.rage }); if (!it) continue;
      let prey = null, best = 600; for (const f of g.fleets) { if (f.ships <= 0 || f.state === 'home') continue; const d = Math.hypot(f.x - m.x, f.y - m.y) - (f.mon === m.id ? 1000 : 0); if (d < best) { best = d; prey = f; } }
      const q = helm(`m${m.id}`, prey ? Math.atan2(prey.y - m.y, prey.x - m.x) : 1.15 + Math.sin(m.id * 2.7) * 0.7 + Math.sin(T * 0.23 + m.id) * 0.4, 0, dt, 3), k = beastModel(m.kind), b = BEASTS[beast];
      ships.bendOf.get(beast).value.set(b.bend, T * b.speed * (m.rage ? 1.8 : 1), b.by, prey ? 0 : 1); ship(k, it, ahead(q.a), c, { wash: -1, beast: k < 0 ? null : beast });
      if (it.seen) { dot(at.x, at.y, at.z, m.rage ? colour('#ff4f6a') : c, 0.22, it.len * 1.8, 4); const hp = m.hp / g.monHp(m.kind, m); if (hp < 0.999) ring(at, it.len * 0.7, 40, colour('#ff4f6a'), 0.9, { some: (a) => a <= hp }); }
      (m.kin ?? []).forEach((o, i) => { const a = o.a + g.T * 0.3, p = spot(m.x + Math.cos(a) * RULES.kinR, m.y + Math.sin(a) * RULES.kinR * 0.8, 30), len = Math.max(LONG.kin[0] * U, LONG.kin[1] / perAt(p)); ship(k, it, ahead(a + 1.57), c, { wash: -1, beast: k < 0 ? null : beast, at: p, len, px: len * perAt(p) }); });
    }
    for (const w of pod) {   // they dive under the floor and come up again (choice)
      const p = whaleAt(sys, w, g.T), q = whaleAt(sys, w, g.T + 3), deep = (t) => Math.sin(t * 0.07 + w.seed) * 0.9 * w.half, l = lift(p.x, p.y), y = l > 0 ? l + w.half * 0.5 : deep(g.T), h = helm(`w${w.id}`, p.dir, y, dt, 4), b = BEASTS[w.id];
      const at = V(p.x * U, h.h * U, p.y * U), it = item(`w${w.id}`, 'whale', at, w.half * 2, LONG.whale[1], { what: w.id }); if (!it) continue; const k = beastModel(w.id), dir = V(q.x - p.x, l > 0 ? 0 : deep(g.T + 3) - deep(g.T), q.y - p.y).normalize();
      ships.bendOf.get(w.id).value.set(b.bend, T * b.speed + w.seed, b.by, 1); ship(k, it, dir, colour('#4fd1ff'), { wash: -1, beast: k < 0 ? null : w.id });
    }
  }
  function small() {   // what fleets mine and find
    for (const d of g.deposits ?? []) { const at = spot(d.x, d.y, 10), c = colour(RES_COLOUR[d.kind]), per = perAt(at), r = Math.max(46 * U, 4 / per), k = d.amt / d.max; if (hidden(at)) continue; const many = 46 * U * per > 5 ? 22 : 4; for (let i = 0; i < many; i++) { const a = H(i + d.id) * TAU + (d.kind === 'gas' || d.kind === 'energy' ? T * 0.5 : 0), w = r * Math.sqrt(H(i * 3 + d.id)); dot(at.x + Math.cos(a) * w, at.y + (H(i * 5 + d.id) - 0.5) * r, at.z + Math.sin(a) * w, c, (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(T * (2 + H(i * 7) * 3) + i))) * (0.35 + 0.65 * k), r * 0.22, 1.6); } }
    for (const b of g.bonuses ?? []) { if (!b.active) continue; const at = spot(b.x, b.y, 30); if (hidden(at)) continue; const c = b.kind === 'mod' ? colour('#b18cff') : b.kind === 'fortify' ? colour('#5ef0a0') : GOLD, r = Math.max(26 * U, 3 / perAt(at)); dot(at.x, at.y, at.z, c, 0.9, r, 3); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU + T, e = i % 2 ? 1 : -1; dot(at.x + Math.cos(a) * r, at.y + Math.sin(a) * r * 0.6 * e, at.z + Math.sin(a) * r, c, 0.8, r * 0.2, 1.3); } }
    flashes = flashes.filter((f) => (f.t += f.dt) < f.life); for (const f of flashes) { const k = f.t / f.life, at = spot(f.x, f.y, HIGH), r = Math.max(f.r * U, f.px / perAt(at)); if (hidden(at)) continue; dot(at.x, at.y, at.z, k < 0.2 ? WHITE : f.c, 1.4 * (1 - k), r * (0.8 + k), 2); ring(at, r * k * 1.6, 24, f.c, 1 - k); }
  }
  const FLASH = { kill: [70, 7, 0.6], teleport: [240, 22, 1], msDown: [360, 30, 1.4], monsterDown: [300, 26, 1.4], beaten: [110, 11, 0.8], pickup: [90, 9, 0.7], monsterBack: [240, 20, 1] };
  let hall = null;

  // ---- the flat map's marks on the floor (view.js, view.lens): ranges, ways, rings; and the see-through station of a teleport
  let floor = [], ghostA = 0;
  function marks() {
    for (const [x, y, c, k, px] of floor) dot(x * U, 5 * U, y * U, c, k, 0, px); floor = [];
    const o = api.play?.ghost; if (!o) return; const at = spot(o.x, o.y, 6), len = Math.max(LONG.ms[0] * U, LONG.ms[1] / perAt(at)), p = g.P(me); ghostA += 0.004;
    ship(shipOf(TEAMS[p.team].color, fleetOf(me)), { at, len, px: len * perAt(at) }, ahead(ghostA), BLUE, { wash: 0.75 }); ring(at, len * 0.72, 44, BLUE, 1, { spin: T * 0.6, least: 2.4 });
  }
  const vp = V(), lens = {
    at(x, y, h = null) { vp.set(x * U, h === null ? 0 : (h + lift(x, y)) * U, y * U).applyMatrix4(viewCam.matrixWorldInverse); if (vp.z > -cam.near) return [-1e5, -1e5]; vp.applyMatrix4(viewCam.projectionMatrix); return [(vp.x + 1) / 2 * stage.width, (1 - vp.y) / 2 * stage.height]; },
    ground(sx, sy) {   // over the horizon: the system's rim that way
      const p = view.ground(sx, sy), far = SIZE * 1.3; if (p && Math.hypot(p.x, p.z) < far) return { x: p.x / U, y: p.z / U };
      const d = t2.set(sx / stage.width * 2 - 1, 1 - sy / stage.height * 2, 0.5).unproject(viewCam).sub(eyeAt), l = Math.hypot(d.x, d.z) || 1, dx = d.x / l, dz = d.z / l, b = eyeAt.x * dx + eyeAt.z * dz, q = b * b - (eyeAt.x ** 2 + eyeAt.z ** 2 - far * far), s = q > 0 ? Math.max(0, -b + Math.sqrt(q)) : 0;
      return { x: (eyeAt.x + dx * s) / U, y: (eyeAt.z + dz * s) / U };
    },
    px: (x, y) => perAt(t2.set(x * U, 0, y * U)) * U,
    hidden: (x, y, h = 30) => hidden(spot(x, y, h)),
    bodyR: (k) => balls.find((b) => b.k === k)?.r ?? g.sys.bodies[k].r,
    // a thing under the finger is that thing's place in the game, though it flies over the floor and is drawn larger from far away; else the floor
    tap(sx, sy) {
      let best = null, least = 1e9; const near = (d, r, k, x, y) => { if (d < r && k < least) { least = k; best = { x, y }; } };
      for (const it of items) if (it.seen && !['whale', 'convoy'].includes(it.kind) && it.id !== 'hall') { const d = Math.hypot(it.sx - sx, it.sy - sy); near(d, Math.max(26, Math.min(it.kind === 'world' ? 1e4 : 120, it.px / 2 + (it.kind === 'world' ? 0 : 6))), d + (it.kind === 'world' ? 14 : it.kind === 'fight' ? 8 : 0), it.at.x / U, it.at.z / U); }
      for (const o of [...(g.deposits ?? []), ...(g.bonuses ?? []).filter((q) => q.active)]) { const [x, y] = lens.at(o.x, o.y, 20), d = Math.hypot(x - sx, y - sy); if (d < 30 && !lens.hidden(o.x, o.y)) near(d, 30, d + 4, o.x, o.y); }
      return best ?? lens.ground(sx, sy);
    },
    ring(x, y, r, c, { step = 14, size = 1.6, spin = 0, a = 1, some = null } = {}) { const n = Math.max(12, Math.min(260, Math.round(TAU * r * lens.px(x, y) / step))), q = colour(c); for (let i = 0; i < n; i++) if (!some || some(i)) { const t = i / n * TAU + spin; floor.push([x + Math.cos(t) * r, y + Math.sin(t) * r, q, a, size * 2]); } },
    line(ax, ay, bx, by, c, { step = 10, size = 1.4, a = 1, off = 0 } = {}) { const [x0, y0] = lens.at(ax, ay), [x1, y1] = lens.at(bx, by), n = Math.max(3, Math.min(200, Math.floor(Math.hypot(x1 - x0, y1 - y0) / step))), q = colour(c); for (let i = 0; i <= n; i++) { const t = ((i + off) % (n + 1)) / n; floor.push([ax + (bx - ax) * t, ay + (by - ay) * t, q, a, size * 2]); } },
  };

  // ---- the camera
  const farAt1 = () => { const fit = Math.tan(cam.fov * Math.PI / 360) * Math.min(1, cam.aspect); return SIZE / fit * ROOM; }, ROOM = 1.04;
  const all = () => (cam.aspect < 0.8 ? { pitch: 0.85, zoom: 1 } : { pitch: 0.62, zoom: 0.78 });   // upright there is height to fill: seen steeper; on its side a tilted system is flat: nearer
  const find = (id) => items.find((o) => o.id === id) ?? null;
  function follow(id) { const it = id == null ? null : find(id); following = it ? id : null; close = null; if (it) { const to = sizeOf(it) * (cam.aspect < 1 ? 3.4 : 2.5) / Math.tan(cam.fov * Math.PI / 360) / 2 / farAt1(); if (view.zoom > to || view.zoom < to * 0.4) close = to; } return following; }
  const sizeOf = (it) => ({ ms: 190, pirate: 92, convoy: 190, fight: 320, fleet: 130, guard: 620 }[it.kind] ?? 0) * U || it.world || it.len;
  function pick(x, y) { let best = null, least = 1e9; for (const it of items) { if (!it.seen) continue; const d = Math.hypot(it.sx - x, it.sy - y), r = Math.max(24, it.px / 2 + 6), k = d + (it.kind === 'world' ? 14 : it.kind === 'fight' ? 8 : 0); if (d < r && k < least) { least = k; best = it.id; } } return best; }
  function worlds() {
    const s = sys.sun; item('sun', 'world', V(), s.r * 2, 0, { world: s.r * 2 * U });
    sys.bodies.forEach((b, i) => { const p = sys.at(i); item(`b${i}`, 'world', V(p.x * U, 0, p.y * U), b.r * 2 * (b.kind === 'comet' ? 3 : 1), 0, { world: b.r * 2 * U * (b.kind === 'comet' ? 4 : b.ringed ? 1.9 : 1), name: b.name, moon: b.kind === 'moon', body: b.kind }); });
  }

  const laid = () => JSON.stringify([g.R, g.sys.sun.kind, g.sys.bodies.map((b) => Math.round(b.a0 * 1e6)), g.sys.plan?.sky ?? null]); let is = '';
  function build() {   // the worlds as this game has them: anew only when it is another system
    if (sys === g.sys) return; sys = g.sys; const now = laid(); if (now === is) return; is = now; U = SIZE / g.R; K = sys.k; pod = whalesOf(sys); helms.clear();
    const design = designOf(sys, { sky: sys.plan?.sky ?? skyFor(g.seed ?? 1, sys.sun.kind) }); space.build(design); const [r, gr, b] = SUNS[sys.sun.kind] ?? SUNS.yellow; lamp.color.setRGB(r, gr, b).lerp(WHITE, 0.5);
  }
  const api = {
    stage, view, state, lens, play: null, race: null, get items() { return items; }, pick, follow, find, get space() { return space; },
    show(game, seat, from = null, standing = null) {
      g = game; me = seat; hall = standing; following = close = null; flashes = []; rise = 0; build(); stage.fit(); view.yaw = 0; view.pitch = 1.5;
      if (from) { view.seen.set(from.x * U, 0, from.y * U); view.zoom = from.span * U / (2 * SIZE * ROOM); } view.whole({ yaw: 0.3, ...all() });
      if (api.play && from) { view.yaw = 0; view.go(from.x * U, from.y * U, view.zoom); view.lean(all().pitch); }   // to play it stays where the flat map was, the same way up, and leans back
    },
    whole() { following = close = null; view.whole(all()); },
    home() { return follow(`ms${me}`); },
    look(x, y, z) { following = close = null; view.go(x * U, y * U, stage.height * U / (2 * Math.tan(cam.fov * Math.PI / 360) * farAt1() * z)); },
    get spot() { return { x: view.seen.x / U, y: view.seen.z / U, z: stage.height * U / (2 * Math.tan(cam.fov * Math.PI / 360) * farAt1() * view.zoom) }; },
    frame(dt, game, events = []) {
      g = game; build(); T += dt; if (stage.lost) return;
      for (const e of events) { const f = FLASH[e.type]; if (f && e.x != null) flashes.push({ x: e.x, y: e.y, r: f[0], px: f[1], life: f[2], t: 0, c: e.team != null ? COL[e.team] ?? GOLD : GOLD }); } if (flashes.length > 40) flashes.splice(0, flashes.length - 40); for (const f of flashes) f.dt = dt;
      const it = following && find(following); if (following && !it) following = close = null;   // it is gone
      if (view.held) close = null;   // your own fingers say how near
      if (it) {
        const k = 1 - Math.exp(-dt * 7); view.seen.x += (it.at.x - view.seen.x) * k; view.seen.z += (it.at.z - view.seen.z) * k;
        if (close !== null) { view.zoom *= (close / view.zoom) ** (1 - Math.exp(-dt * 4)); if (Math.abs(Math.log(view.zoom / close)) < 0.03) close = null; } view.go(view.seen.x, view.seen.z);
      }
      rise += ((it ? it.at.y : 0) - rise) * (1 - Math.exp(-dt * 7)); const far = view.place(cam, 2 * SIZE, { room: ROOM, dt }); cam.near = Math.max(0.002, far * 0.03); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      world.position.set(-view.seen.x, -rise, -view.seen.z); world.updateMatrixWorld(); eyeAt.copy(cam.position).sub(world.position); eye.position.copy(cam.position); viewCam.copy(cam, false); viewCam.position.copy(eyeAt); viewCam.updateMatrixWorld(); frustum.setFromProjectionMatrix(M4.multiplyMatrices(viewCam.projectionMatrix, viewCam.matrixWorldInverse));
      const per = stage.height / (2 * Math.tan(cam.fov * Math.PI / 360) * far) * U; space.move({ T: g.T, clock: T, cam, per }); space.sky.paint(stage.three);
      balls = [{ x: 0, y: 0, r: sys.sun.r }]; sys.bodies.forEach((b, i) => { if (b.kind !== 'comet') { const p = sys.at(i); balls.push({ k: i, x: p.x, y: p.y, r: b.r * (b.kind === 'planet' ? space.grow(b.r, per) : 1) }); } });
      items = []; n = 0; state.ships = state.boxes = 0; ships.begin(); worlds(); motherships(dt); fleets(dt); guards(dt); fights(); structures(); living(dt); small(); marks(); ships.flush();
      geo.setDrawRange(0, n); for (const [k, size] of Object.entries(D)) { const a = geo.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, n * size); a.needsUpdate = true; }
      state.dots = n; state.models = [...ships.models.values()].filter((q) => q.n).length; for (const [k, q] of helms) if (T - q.seen > 5) helms.delete(k);
      stage.judge(dt * 1000); stage.draw();
    },
  };
  return api;
}
