// Last Man Standing: the extra effects of the 3D fight (docs/lms/battles.md, "Extra effects"; Phex, 2026-12-26: "add them all with an
// effects button popping up a menu and to enable them each and a slider: none, medium, max"). Each can be off, all get stronger with the
// slider. Looks and sound only: nothing here changes the game. What moves by itself is moved by the graphics card (fight-fx.js cardList).
//
//   EFFECTS                    [{ id, icon, word, about }] for a menu
//   const extra = createFightExtra(kit)      kit: what fight-3d.js has: { scene, cam, time, scale, dot, boom, put, fx, crowd(at), effects }   crowd: how full it is there
//     effects(): { amount: 0 none .. 0.5 medium .. 1 max, off: [ids] }, or null: none of them
//   extra.amount(id)           0..1 how strong that one is now, 0: off
//   extra.show(o)              another fight: { reach, yaw } how far out it goes and where it is seen from
//   extra.frame(dt)            before the fleets: the sky, the ships that go down
//   extra.behind(s, id, last)  how far behind its place a fleet still is as the sides jump in; it arrives with a flash
//   extra.power(f, s, o)       what its flagship does: o { c, dir, n, aim: spot or null, other(): a second enemy's spot, on, dt }
//   extra.jammed(c, until, T)  its lights as they flicker while a Jammer has it, or c
//   extra.hit(p, from, c)      a shot lands on a shield
//   extra.lost(p, v, c)        a ship is lost there: what stays
//   extra.fall(o)              a flagship goes down: { k, p, dir, v, len, c, lead }; false: that one is off
//   extra.send()               after them
//   extra.sound                fight-sound.js; extra.state: numbers for tests
import * as THREE from 'three';
import { cardList, createFightFx, NOISE } from './fight-fx.js';
import { createFightSound } from './fight-sound.js';
import { t as txt } from '../../ui/text.js';

export const EFFECTS = Object.freeze([
  { id: 'powers', icon: 'burst', word: txt('Powers'), about: txt('What each flagship can do is there to be seen') },
  { id: 'dying', icon: 'damage', word: txt('Wrecks'), about: txt('The flagship of a beaten fleet burns, breaks and blows up') },
  { id: 'shields', icon: 'shield', word: txt('Shields'), about: txt('Shots ripple on shields') },
  { id: 'jump', icon: 'jump', word: txt('Jump in'), about: txt('The sides drop in out of streaks of light') },
  { id: 'traces', icon: 'ruin', word: txt('Debris'), about: txt('Wreckage and glowing dust stay where ships were lost') },
  { id: 'sky', icon: 'planet', word: txt('Space'), about: txt('A planet, a bright sun or a belt of rocks, each fight another') },
  { id: 'sound', icon: 'sound', word: txt('Sound'), about: txt('Lasers, charge-ups, explosions and engines, louder up close') },
].map(Object.freeze));

// choices: how many at most at Max (Medium about half), how long things take, in seconds
const MOST = { domes: 120, rings: 900, falling: 12, embers: 5000, debris: 700, rocks: 640 };
const FALL = 4.6, FAR_JUMP = 420, JUMP_S = 0.6;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), rnd = (a = 1) => (Math.random() * 2 - 1) * a, UP = V(0, 1, 0), ZERO = V();
const WHITE = new THREE.Color(1, 1, 1), FIRE = new THREE.Color(1, 0.45, 0.12), VIOLET = new THREE.Color(0.75, 0.45, 1), ICE = new THREE.Color(0.6, 0.85, 1);

export function createFightExtra({ scene, cam, time, scale, dot, boom, put, fx, crowd, effects }) {
  const amount = (id) => { const e = effects(); return e && !e.off?.includes(id) ? e.amount : 0; };
  const state = { domes: 0, rings: 0, falling: 0, fallAt: null, fell: 0, embers: 0, jumping: 0, powers: {}, planet: false, belt: false }, a1 = V(), a2 = V(), a3 = V(), col = new THREE.Color(), dim = new THREE.Color();
  const sound = createFightSound({ volume: () => amount('sound'), cam }), additive = (o) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, ...o });
  const old = createFightFx({ scene, time, scale, room: { flames: 1, streaks: 1, smoke: 160, wrecks: MOST.debris } });   // wreckage that stays has its own room, new wrecks do not push it out
  const quad = new THREE.BufferGeometry(); quad.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3)); quad.setIndex([0, 1, 2, 2, 1, 3]);

  // ---------- rings: a shock wave (0), a ripple on a shield (1), a Jammer's waves (2), each lying across its own direction ----------
  const rings = cardList(scene, quad, { aP: 3, aN: 3, aV: 3, aC: 3, aT: 4 }, MOST.rings, additive({ uniforms: { uT: time },
    vertexShader: `uniform float uT; attribute vec3 aP, aN, aV, aC; attribute vec4 aT; varying vec2 q; varying vec3 c; varying float k, kind;   // aT: born, life, size, kind
      void main() { float age = uT - aT.x; k = age / max(aT.y, 0.001); kind = aT.w; q = position.xy; c = aC; vec3 n = normalize(aN), u = normalize(cross(n, abs(n.y) > 0.9 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0))), v = cross(n, u);
        float r = aT.z * (kind < 0.5 ? 1.0 - pow(1.0 - clamp(k, 0.0, 1.0), 3.0) : kind < 1.5 ? 1.0 : 0.35 + 0.65 * k); vec3 p = aP + aV * age + (u * position.x + v * position.y) * r;
        if (kind > 0.5 && kind < 1.5) p -= n * dot(q, q) * aT.z * 0.35;
        gl_Position = k >= 1.0 || age < 0.0 || aT.y <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec2 q; varying vec3 c; varying float k, kind;
      float hex(vec2 p) { p.x *= 1.1547; p.y += mod(floor(p.x), 2.0) * 0.5; p = abs(mod(p, 1.0) - 0.5); return abs(max(p.x * 1.5 + p.y, p.y * 2.0) - 1.0); }
      void main() { float r = length(q); if (r > 1.0) discard; float a;
        if (kind < 0.5) a = (smoothstep(0.72, 0.97, r) * (1.0 - smoothstep(0.97, 1.0, r)) + 0.12 * r * r) * (1.0 - k) * (1.0 - k) * 1.8;
        else if (kind < 1.5) { float w = exp(-pow((r - k * 0.95) * 7.0, 2.0)); a = (w * (0.5 + 0.9 * (1.0 - smoothstep(0.04, 0.2, hex(q * 4.0)))) + exp(-r * r * 22.0) * (1.0 - k)) * (1.0 - k) * (1.0 - r * r) * 1.5; }
        else a = pow(0.5 + 0.5 * cos((r - 0.92) * 34.0), 8.0) * smoothstep(0.45, 0.9, r) * (1.0 - smoothstep(0.96, 1.0, r)) * (1.0 - k) * min(1.0, k * 8.0);
        gl_FragColor = vec4(c * a, 1.0); }` }), 3, time);
  const put3 = (a, i, v) => { a.array[i * 3] = v.x; a.array[i * 3 + 1] = v.y; a.array[i * 3 + 2] = v.z; }, put4 = (a, i, ...v) => a.array.set(v, i * 4);
  function ring(kind, p, n, c, k, size, life, v = ZERO) { const i = rings.next(); if (i < 0) return; const R = rings.A; put3(R.aP, i, p); put3(R.aN, i, n); put3(R.aV, i, v); R.aC.array.set([c.r * k, c.g * k, c.b * k], i * 3); put4(R.aT, i, time.value, life, size, kind); state.rings++; }

  // ---------- a Bulwark's dome: half a shell with light that climbs it ----------
  const domeGeo = new THREE.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), domes = new THREE.InstancedMesh(domeGeo, additive({ uniforms: { uT: time },
    vertexShader: 'varying vec3 n, v, p, c; void main() { p = position; c = instanceColor; vec4 m = modelViewMatrix * instanceMatrix * vec4(position, 1.0); n = normalize(mat3(modelViewMatrix * instanceMatrix) * normal); v = normalize(-m.xyz); gl_Position = projectionMatrix * m; }',
    fragmentShader: `varying vec3 n, v, p, c; uniform float uT; void main() { float f = pow(1.0 - abs(dot(n, v)), 2.6), y = p.y, a = atan(p.z, p.x) * 5.093, l = 1.0 - smoothstep(0.0, 0.09, abs(fract(a) - 0.5)), b = 1.0 - smoothstep(0.0, 0.1, abs(fract(y * 5.0) - 0.5)), w = pow(0.5 + 0.5 * sin(y * 7.0 - uT * 2.4), 4.0);
      gl_FragColor = vec4(c * (f * 0.55 + (l + b) * 0.03 + (l + b) * w * 0.16) * smoothstep(-0.2, 0.15, y), 1.0); }` }), MOST.domes);
  domes.setColorAt(0, WHITE); domes.count = 0; domes.frustumCulled = false; domes.renderOrder = 2; scene.add(domes); const M = new THREE.Matrix4(), Q = new THREE.Quaternion();
  function dome(p, r, c, k) { if (domes.count >= domes.instanceMatrix.count * (0.4 + 0.6 * amount('powers'))) return; domes.setMatrixAt(domes.count, M.compose(p, Q.identity(), a3.set(r, r * 0.72, r))); domes.setColorAt(domes.count++, col.copy(c).lerp(WHITE, 0.25).multiplyScalar(k)); }

  // ---------- dust that glows for a while where ships were lost ----------
  const embers = cardList(scene, quad, { aP: 3, aV: 3, aC: 3, aT: 4 }, MOST.embers, additive({ uniforms: { uT: time, uScale: scale },
    vertexShader: `uniform float uT, uScale; attribute vec3 aP, aV, aC; attribute vec4 aT; varying vec2 q; varying vec3 c;   // aT: born, life, size, its own number
      void main() { float age = uT - aT.x, k = age / max(aT.y, 0.001); q = position.xy; vec4 m = viewMatrix * vec4(aP + aV * (1.0 - exp(-0.5 * age)) / 0.5, 1.0); m.xy += q * max(aT.z, 1.2 * -m.z / uScale);
        c = aC * min(1.0, age * 2.0) * (1.0 - k) * (aT.z > 1.5 ? 1.0 : 0.6 + 0.4 * sin(uT * (2.0 + aT.w) + aT.w * 9.0)); gl_Position = k >= 1.0 || age < 0.0 || aT.y <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * m; }`,
    fragmentShader: 'varying vec2 q; varying vec3 c; void main() { float d = dot(q, q); if (d > 1.0) discard; gl_FragColor = vec4(c * exp(-d * 4.0) * (1.0 - d), 1.0); }' }), 2, time);
  function ember(p, v, c, k, size, life) { const i = embers.next(); if (i < 0) return; const E = embers.A; put3(E.aP, i, p); put3(E.aV, i, v); E.aC.array.set([c.r * k, c.g * k, c.b * k], i * 3); put4(E.aT, i, time.value, life, size, rnd(3)); state.embers++; }
  let cloudAt = 0;
  function lost(p, v, c) {
    sound.play('boom', p); const k = amount('traces'); if (!k || Math.random() < 0.94 * crowd(p)) return;   // in the crowd one ship in many leaves something, so there is room for what is near
    if (Math.random() < 0.35 + 0.65 * k) old.wreck(p, a1.copy(v).multiplyScalar(0.8).add(a2.set(rnd(0.8), rnd(0.6), rnd(0.8))), 0.35 + Math.random() * 0.6, 25 + 40 * k * Math.random());
    for (let i = 0; i < 3 + 9 * k; i++) ember(p, a1.set(rnd(1.6), rnd(1), rnd(1.6)), i % 3 ? FIRE : c, 0.9, 0.09 + Math.random() * 0.12, 8 + Math.random() * 22 * k);
    if (time.value - cloudAt > 0.35 / k || time.value < cloudAt) { cloudAt = time.value; ember(p, a1.set(rnd(0.3), rnd(0.2), rnd(0.3)), col.copy(FIRE).lerp(c, 0.5), 0.07, 3 + Math.random() * 4, 12 + 10 * k); }   // a faint cloud; few, they are wide
  }

  // ---------- a shot on a shield ----------
  function hit(p, from, c, size = 1) { const k = amount('shields'); if (!k || Math.random() < 0.94 * crowd(p)) return; const n = a1.subVectors(from, p); if (n.lengthSq() < 1e-6) n.copy(UP); n.normalize(); ring(1, a2.copy(p).addScaledVector(n, 0.75), n, c, 0.35 + 0.75 * k, (1 + 1.1 * k) * size, 0.55); sound.play('hit', p); }

  // ---------- what the flagships do ----------
  function bolt(a, b, c, k) {   // lightning: a jagged row of streaks
    let was = a.clone(); const n = 7, l = a.distanceTo(b); for (let i = 1; i <= n; i++) { const q = a.clone().lerp(b, i / n); if (i < n) q.add(a3.set(rnd(), rnd(), rnd()).multiplyScalar(l * 0.07)); fx.streak(was, q, c, 0.16 * k + 0.08, 0.32); fx.streak(was, q, WHITE, 0.05, 0.2); was = q; }
  }
  function power(f, s, { c, dir, n, aim, other, on, dt, flag = f.flag }) {
    const k = amount('powers'); if (!k || !flag) return; const r = (14 + n * 0.7) * 0.2 + 1.2, busy = 1 + 2.5 * crowd(s.pos);
    if (flag === 'guard') { dome(a1.copy(s.pos).setY(s.pos.y - r * 0.25), r, c, (0.35 + 0.6 * k) * (1 - 0.4 * crowd(s.pos))); state.powers.guard = (state.powers.guard ?? 0) + 1; return; }
    if (flag === 'shift') {   // it is not what it was: violet and icy lights run round it, faster while its effect is on
      for (let m = dt * (on ? 60 : 22) * k / busy; m > Math.random(); m--) { const w = Math.random() * 6.283, x = Math.cos(w), z = Math.sin(w), h = rnd(0.7); dot(a1.set(s.pos.x + x * r, s.pos.y + h, s.pos.z + z * r), a2.set(-z, 0.15, x).multiplyScalar(on ? 9 : 5), m % 2 > 1 ? VIOLET : ICE, 0.8, 0.26, 0.4, 1.3); }
      state.powers.shift = (state.powers.shift ?? 0) + 1; return;
    }
    if (!aim || (s.pw = (s.pw ?? Math.random() * 1.5) - dt) > 0) return; s.pw = (1.5 + Math.random() * 0.8) * busy / (0.5 + k); state.powers[flag] = (state.powers[flag] ?? 0) + 1;
    const from = s.flag, way = a1.subVectors(aim, from), far = way.length() || 1; way.divideScalar(far);
    if (flag === 'pierce') { const end = aim.clone().addScaledVector(way, Math.min(22, far * 0.7)); fx.streak(from, end, c, 0.3 + 0.35 * k, 0.5); fx.streak(from, end, WHITE, 0.12, 0.34); ring(0, aim, way, WHITE, 0.6 * k, 2.6, 0.4); sound.play('pierce', from); }   // through its target and on
    else if (flag === 'jam') { const v = way.clone().multiplyScalar(far / 1.1); for (let i = 0; i < 1 + 2 * k; i++) ring(2, a2.copy(from).addScaledVector(way, 1.5 + i * 2.2), way, col.copy(c).lerp(VIOLET, 0.4), 0.5 + 0.5 * k, 3.5 + k * 2, 1.1, v); sound.play('jam', from); }
    else if (flag === 'burst') { const to = other(); if (to) { bolt(aim, to, c, k); ring(0, to, UP, c, 0.7 * k, 3, 0.45); sound.play('burst', aim); } }   // its hit jumps on to a second fleet
  }
  const jammed = (c, until, T) => (amount('powers') && T < until ? dim.copy(c).multiplyScalar(0.4 + 0.25 * Math.sin(T * 9 + until * 5)) : c);   // its lights are low and swell; not on and off each frame, that is a flicker

  // ---------- a flagship goes down: fires along the hull, it breaks in two, a flash and a shock wave ----------
  let falling = [];
  function fall({ k: model, p, dir, v, len, c, lead = false }) {
    const k = amount('dying'); if (!k) return false; if (model < 0 || falling.length >= MOST.falling * (0.3 + 0.7 * k)) { boom(p, len * 0.35, c, 20); sound.play('boom', p); return true; }
    const spots = Array.from({ length: Math.round(3 + 4 * k) }, () => V(rnd(0.13), 0.05 + Math.random() * 0.08, rnd(0.4))); falling.push({ model, p: p.clone(), dir: dir.clone().normalize(), v: v.clone().clampLength(0, 2.2), len, c, t: 0, s: FALL * (0.7 + 0.5 * k) * (lead ? 1.6 : 1), k, roll: 0, way: rnd() > 0 ? 1 : -1, spots, pop: 0.4, big: lead ? 1.5 : 1, lead, get age() { return this.t; }, get left() { return this.s - this.t; } }); state.fell++; return true;
  }
  function goDown(dt) {
    falling = falling.filter((d) => {
      d.t += dt; const u = d.t / d.s, cut = Math.max(0, (u - 0.66) / 0.34), side = a3.crossVectors(UP, d.dir).normalize().clone(); d.v.multiplyScalar(Math.exp(-dt * 0.35)); d.p.addScaledVector(d.v, dt); d.p.y -= dt * 0.5 * u; d.roll += dt * d.way * (0.08 + 0.3 * u);
      const at = (q) => a1.copy(d.p).addScaledVector(side, q.x * d.len).addScaledVector(d.dir, (q.z + Math.sign(q.z) * cut * 0.22) * d.len).setY(d.p.y + q.y * d.len);
      if (u >= 1) {   // the end of it
        dot(d.p, ZERO, WHITE, 0.3, d.len * 5.5 * d.big, 0, 1.6); dot(d.p, ZERO, FIRE, 0.9, d.len * 4, 0, 1); boom(d.p, d.len * 0.42, d.c, 40); ring(0, d.p, a2.set(rnd(0.3), 1, rnd(0.3)), col.copy(ICE).lerp(WHITE, 0.5), 0.7 + 0.8 * d.k, d.len * (4 + 3 * d.k), 1.5); if (d.k > 0.6) ring(0, d.p, a2.set(rnd(), 0.6, rnd()), FIRE, 0.8, d.len * 4, 1);
        for (let i = 0; i < 8 + 12 * d.k; i++) { a2.set(rnd(), rnd(0.6), rnd()).normalize(); fx.wreck(d.p, a1.copy(a2).multiplyScalar(3 + Math.random() * 7), d.len * (0.05 + Math.random() * 0.13), 5 + Math.random() * 5); if (i < 12) fx.smoke(d.p, a1.copy(a2).multiplyScalar(7 + Math.random() * 6), d.len * 0.3, 2 + Math.random(), 1); }   // the wave drives the smoke outwards
        for (let i = 0; i < 3; i++) lost(d.p, d.v, d.c); sound.play('big', d.p); return false;
      }
      const tint = dim.copy(d.c).multiplyScalar((Math.random() < 0.3 + u ? 0.15 : 0.8) * (1 - 0.7 * u));   // its lights go out
      if (!cut) put(d.model, 0, d.p, a2.copy(d.dir), d.roll, d.len, tint, 0.15);
      else for (const w of [1, -1]) put(d.model, w > 0 ? 'bow' : 'stern', a1.copy(d.p).addScaledVector(d.dir, w * cut * 0.22 * d.len).setY(d.p.y + w * d.way * cut * 0.05 * d.len), a2.copy(d.dir).addScaledVector(UP, w * d.way * cut * 0.22).normalize(), d.roll + w * cut * 0.5, d.len, tint, 0.15);
      for (const q of d.spots) { if (Math.random() > dt * 34 * (0.45 + u)) continue; at(q); dot(a1, a2.set(rnd(0.6), 1 + Math.random(), rnd(0.6)), FIRE, 0.5 + Math.random() * 0.4, d.len * (0.14 + 0.14 * u), 0.5, 1); if (Math.random() < 0.3) fx.smoke(a1, a2.set(rnd(0.5), 1, rnd(0.5)), d.len * 0.12, 1.6, 0.8); }
      if ((d.pop -= dt) <= 0) { d.pop = (0.35 + Math.random() * 0.5) * (1.2 - 0.6 * u); boom(at(d.spots[Math.floor(Math.random() * d.spots.length)]).clone(), d.len * 0.09, d.c, 8); sound.play('boom', d.p); }
      return true;
    });
    state.falling = falling.length; state.fallAt = falling[0]?.p ?? null;
  }

  // ---------- the sides jump in ----------
  let opened = -1, late = 0;
  function behind(s, id, last) {
    if (s.here || opened < 0) return 0; const k = amount('jump'); if (s.leap === true) s.leap = time.value; const t = time.value - (s.leap || opened),   // s.leap: it jumps into the running fight
      u = (t - (last ? 1.15 : 0.1 + (id * 0.618) % 1 * 0.8)) / JUMP_S;   // a mothership comes last
    if (!s.at0) { s.at0 = true; if (!k || t > 0.5) { s.here = true; return 0; } }
    if (u >= 1) {
      s.here = true; const cos = Math.cos(s.a), sin = Math.sin(s.a), size = last ? 9 : 5; dot(s.pos, ZERO, WHITE, 0.25, size * (0.5 + k), 0, 1.1); dot(s.pos, ZERO, s.c, 0.5, size * 1.8 * (0.5 + k), 0, 0.8); a3.set(cos, 0, sin);
      const many = Math.round((last ? 16 : 10) * k * (1 - 0.8 * crowd(s.pos))) + 1; for (let i = 0; i < many; i++) { a1.set(s.pos.x + rnd(3.4), s.pos.y + rnd(1), s.pos.z + rnd(3.4)); a2.copy(a1).addScaledVector(a3, -30 - Math.random() * 60 * k); fx.streak(a2, a1, s.c, 0.34, 0.9 + 0.5 * k); fx.streak(a2, a1, WHITE, 0.1, 0.5); }
      if (last || Math.random() > crowd(s.pos)) ring(0, s.pos, a3, s.c, 0.5 + 0.5 * k, last ? 12 : 6.5, 0.7); sound.play('jump', s.pos); return 0;
    }
    late++; return FAR_JUMP * (1 - Math.max(0, u)) ** 3;
  }

  // ---------- the surroundings, another one each fight: they stand still in the sky as the camera moves ----------
  const planet = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { sunAt: { value: V(1, 0, 0) }, a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, air: { value: new THREE.Color() }, uS: { value: 0 }, uGas: { value: 0 }, uT: time },
    vertexShader: 'varying vec3 n, p, e; void main() { p = position; n = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); e = normalize(cameraPosition - w.xyz); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `varying vec3 n, p, e; uniform vec3 sunAt, a, b, air; uniform float uS, uGas, uT; ${NOISE}
      float f(vec2 q) { float s = 0.0, k = 0.5; for (int i = 0; i < 5; i++) { s += n1(q) * k; q = q * 2.07 + 5.3; k *= 0.5; } return s; }
      float tri(vec3 q) { vec3 w = abs(p); w /= w.x + w.y + w.z; return f(q.yz) * w.x + f(q.zx + 7.0) * w.y + f(q.xy + 13.0) * w.z; }
      void main() { vec3 N = normalize(n), E = normalize(e); float w = tri(p * 3.0 + uS), l = dot(N, sunAt), day = smoothstep(-0.12, 0.5, l); vec3 c;
        if (uGas > 0.5) { float y = p.y * 7.0 + (w - 0.5) * 1.3 + uS; c = mix(a, b, 0.5 + 0.5 * sin(y * 2.0) * (0.6 + 0.4 * sin(y * 5.3))); }
        else { float land = smoothstep(0.47, 0.53, w); c = mix(a * 0.55, b * (0.6 + 0.8 * tri(p * 9.0 + uS)), land); float ice = smoothstep(0.78, 0.9, abs(p.y) + (w - 0.5) * 0.4); c = mix(c, vec3(0.8, 0.86, 0.95), ice); float cl = smoothstep(0.52, 0.72, tri(p * 4.5 - uS + uT * 0.004)); c = mix(c, vec3(0.85), cl * 0.7); }
        float rim = pow(1.0 - max(0.0, dot(N, E)), 3.0); gl_FragColor = vec4(c * day * 0.75 + air * rim * (0.08 + 1.1 * smoothstep(-0.3, 0.4, l)), 1.0); }` }));
  planet.renderOrder = -10; planet.frustumCulled = false; planet.visible = false; scene.add(planet);
  const glare = new THREE.Mesh(quad, additive({ uniforms: { c: { value: new THREE.Color() }, k: { value: 0 } }, vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec2 q; uniform vec3 c; uniform float k; void main() { float d = length(q); if (d > 1.0) discard; float w = atan(q.y, q.x), s = pow(abs(cos(w * 3.0)), 60.0) * 0.5 + pow(abs(cos(w * 5.0 + 0.6)), 90.0) * 0.25, f = 1.0 - d;
      vec3 o = vec3(1.0) * exp(-d * d * 900.0) * 3.0 + c * (exp(-d * 9.0) * 0.9 + s * exp(-d * 5.0) * 0.55 + exp(-abs(q.y) * 60.0) * exp(-abs(q.x) * 3.0) * 0.35); gl_FragColor = vec4(o * f * f * k, 1.0); }` }));
  glare.renderOrder = -5; glare.frustumCulled = false; glare.visible = false; scene.add(glare);
  // a ghost of the sun in the lens, a few along the line through the middle of the picture (from Medium up only faint)
  const ghosts = [0.55, 0.2, -0.35, -0.7].map((at, i) => { const o = new THREE.Mesh(quad, additive({ depthTest: false, uniforms: { c: { value: new THREE.Color(['#7fb0ff', '#a98bff', '#7ff0d0', '#ffb27f'][i]) }, k: { value: 0 } }, vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 q; uniform vec3 c; uniform float k; void main() { float d = length(q); if (d > 1.0) discard; gl_FragColor = vec4(c * k * (0.35 + smoothstep(0.6, 0.98, d)) * (1.0 - smoothstep(0.96, 1.0, d)), 1.0); }' })); o.userData = { at, size: [0.06, 0.03, 0.045, 0.1][i] }; o.visible = false; o.frustumCulled = false; o.renderOrder = 5; scene.add(o); return o; });
  const rockGeo = new THREE.IcosahedronGeometry(1, 1); { const p = rockGeo.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.78 + 0.3 * Math.abs(Math.sin(x * 5.1 + y * 3.7) * Math.cos(z * 4.3 - y * 2.9)); p.setXYZ(i, x * k * 1.25, y * k * 0.8, z * k); } rockGeo.computeVertexNormals(); }
  rockGeo.computeBoundingSphere(); const rocks = new THREE.InstancedMesh(rockGeo, new THREE.MeshStandardMaterial({ color: '#6d6470', roughness: 0.95, flatShading: true }), MOST.rocks); rocks.frustumCulled = false; rocks.visible = false; scene.add(rocks);
  const WORLDS = [['#1c4f8c', '#5d7a44', '#6fb4ff', 0], ['#8a4a30', '#c98a5a', '#ff9a6a', 0], ['#c9a37a', '#7a4a3a', '#ffd0a0', 1], ['#3d5fa8', '#9fc4e8', '#8fc0ff', 1], ['#5a3a7a', '#a86a9a', '#d090ff', 1]];
  const sky = { sun: V(1, 0.12, 0), planet: V(0, 0, 1), size: 0.25, has: 0, sunCol: new THREE.Color('#ffe2b8') };
  function clear() { falling = []; rings.restart(); embers.restart(); old.clear(); }   // no more blasts: the picture goes on somewhere else
  function show({ reach, yaw }) {
    opened = time.value; late = 0; clear(); Object.assign(state, { rings: 0, embers: 0, fell: 0, powers: {} }); cloudAt = 0;
    const away = yaw + Math.PI, side = Math.random() < 0.5 ? 1 : -1, w = WORLDS[Math.floor(Math.random() * WORLDS.length)], U = planet.material.uniforms; sky.has = Math.floor(Math.random() * 3);   // 0: a planet, 1: a belt, 2: both; a sun always
    sky.sun.set(Math.cos(away + side * 0.38), 0.1, Math.sin(away + side * 0.38)).normalize(); const pa = away - side * (0.42 + Math.random() * 0.25); sky.planet.set(Math.cos(pa), -0.02 - Math.random() * 0.1, Math.sin(pa)).normalize(); sky.size = 0.17 + Math.random() * 0.13;
    U.a.value.set(w[0]); U.b.value.set(w[1]); U.air.value.set(w[2]); U.uGas.value = w[3]; U.uS.value = Math.random() * 40; planet.rotation.set(rnd(0.4), Math.random() * 6, rnd(0.4));
    // lit from the side the sun is on, a little from the front, so more than a sickle is seen
    U.sunAt.value.copy(sky.sun).addScaledVector(sky.planet, -0.75).setY(0.35).normalize();
    const R = Math.max(105, reach * 1.45); for (let i = 0; i < MOST.rocks; i++) { const a = Math.random() * 6.283, r = R * (1 + Math.random() ** 1.6 * 0.75), size = 0.5 + 5.5 * Math.random() ** 5; rocks.setMatrixAt(i, M.compose(a1.set(Math.cos(a) * r, -16 + rnd(7) + rnd(7), Math.sin(a) * r), Q.setFromEuler(new THREE.Euler(rnd(3), rnd(3), rnd(3))), a2.setScalar(size * Math.max(1, reach / 160)))); } rocks.instanceMatrix.needsUpdate = true; rocks.rotation.y = 0;
  }
  function surroundings(dt) {
    const k = amount('sky'), far = cam.far * 0.42; planet.visible = state.planet = !!k && sky.has !== 1; rocks.visible = state.belt = !!k && sky.has !== 0; glare.visible = !!k; rocks.count = Math.round(MOST.rocks * k); rocks.rotation.y += dt * 0.004;
    if (!k) { for (const o of ghosts) o.visible = false; return; }
    planet.position.copy(cam.position).addScaledVector(sky.planet, far); planet.scale.setScalar(far * Math.sin(sky.size)); planet.rotation.y += dt * 0.004;
    glare.position.copy(cam.position).addScaledVector(sky.sun, far * 1.05); glare.quaternion.copy(cam.quaternion); glare.scale.setScalar(far * (0.45 + 0.35 * k)); glare.material.uniforms.c.value.copy(sky.sunCol); glare.material.uniforms.k.value = 0.6 + 0.5 * k;
    a1.copy(glare.position).project(cam); const seen = a1.z < 1 ? Math.max(0, 1 - Math.max(Math.abs(a1.x), Math.abs(a1.y)) ** 4) : 0, x = a1.x, y = a1.y, h = 2 * Math.tan(cam.fov * Math.PI / 360) * 10;
    for (const o of ghosts) { o.visible = k > 0.6 && seen > 0.02; if (!o.visible) continue; a2.set(x * o.userData.at, y * o.userData.at, 0.5).unproject(cam).sub(cam.position).normalize(); o.position.copy(cam.position).addScaledVector(a2, 10); o.quaternion.copy(cam.quaternion); o.scale.setScalar(h * o.userData.size); o.material.uniforms.k.value = 0.1 * seen; }
  }

  return {
    amount, sound, state, sky, show, clear, behind, power, jammed, hit, lost, fall,
    get falls() { return falling; },   // the flagships going down now, for the camera
    get sunAt() { return amount('sky') ? sky.sun : null; },
    hides: (v) => amount('sky') > 0 && sky.has !== 1 && v.dot(sky.planet) > Math.cos(sky.size),   // a star there is behind the planet
    frame(dt) { state.jumping = late; late = 0; domes.count = 0; surroundings(dt); goDown(dt); },
    send() { rings.send(); embers.send(); old.send(); domes.instanceMatrix.needsUpdate = true; domes.instanceColor.needsUpdate = true; state.domes = domes.count; },
  };
}
