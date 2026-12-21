// Ships in battle (docs/ships.md, "Battle"): two ships face each other and fight in a loop,
// every effect drawn as glowing dots, boss-fight style (games/lms/battle-fx.js and the mock
// docs/mocks/lms/battles.jpg): engine trails; Last Man Standing's fleet types as weapons
// (darts: homing missiles with smoke; lance: charge, then a wavy beam; ward: a hex shield
// round itself and quick bolts); sparks and a shock ring where a shot lands, the shield
// flaring instead when it holds; and at the end a burst into dots, then back after a while.
//
//   createBattle(scene, sides) -> { update(dt), hp, kills, shots, hits, alive, dispose }
//   sides: [{ root, kind: 'darts'|'lance'|'ward', color: THREE.Color, len, dots: Float32Array }]
//          two ships, root placed and turned to face the other (its nose is its local +z),
//          dots: its highlight dots in root space (the burst uses them).
import * as THREE from 'three';

export const WEAPONS = Object.freeze({
  darts: { name: 'Darts', every: 2.8, power: 0.07 },
  lance: { name: 'Lances', every: 4.2, power: 0.2 },
  ward: { name: 'Wards', every: 3.2, power: 0.05, shield: 0.5 }, // a ward's shield takes half of each hit
});

const MAX = 16000; // dots alive at once
const HOT = new THREE.Color(1, 0.92, 0.75), SMOKE = new THREE.Color(0.55, 0.6, 0.7), WHITE = new THREE.Color(1, 1, 1);

export function createBattle(scene, sides) {
  // ---- the dot pool: one Points, filled from the front, oldest overwritten ----
  const pos = new Float32Array(MAX * 3), vel = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), base = new Float32Array(MAX * 3);
  const life = new Float32Array(MAX), max = new Float32Array(MAX), size = new Float32Array(MAX), drag = new Float32Array(MAX);
  let head = 0;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 400 } },
    vertexShader: `uniform float uScale; attribute vec3 aCol; attribute float aSize; varying vec3 vCol;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vCol = aCol;
        gl_PointSize = aSize <= 0.0 ? 0.0 : max(1.5, aSize * uScale * 0.16 / -mv.z); }`, // sizes in tenths of a unit: a battle is seen from far
    fragmentShader: `varying vec3 vCol; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; vec3 c = vCol * 1.6 * exp(-d * 2.0); gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0)); }`, // alpha by brightness: a faint dot must not darken the sky behind the canvas
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const cloud = new THREE.Points(geo, mat); cloud.frustumCulled = false; scene.add(cloud);
  const spawn = (p, v, c, t, s, dr = 0) => {
    const i = head; head = (head + 1) % MAX;
    pos.set([p.x, p.y, p.z], i * 3); vel.set([v.x, v.y, v.z], i * 3); base.set([c.r, c.g, c.b], i * 3);
    life[i] = t; max[i] = t; size[i] = s; drag[i] = dr;
  };
  const rnd = (a = 1) => (Math.random() * 2 - 1) * a;
  const many = (perSecond, dt) => Math.floor(perSecond * dt + Math.random()); // as many a second, whatever the frame rate
  let DT = 1 / 60;
  const V = () => new THREE.Vector3();
  const dir3 = () => V().set(rnd(), rnd(), rnd()).normalize();

  // ---- where things are on a ship ----
  const at = (s, x, y, z) => V().set(x, y, z).applyMatrix4(s.root.matrixWorld);
  const nose = (s) => at(s, 0, 0, s.len * 0.5);
  const centre = (s) => at(s, 0, 0, 0);
  const forward = (s) => V().set(0, 0, 1).transformDirection(s.root.matrixWorld);

  // a ward's shield: a shell of dots round it, brighter where it was hit
  for (const s of sides) {
    s.hp = 1; s.down = 0; s.timer = 0.6 + Math.random();
    if (s.kind !== 'ward') continue;
    const n = 1400, p = new Float32Array(n * 3), glow = new Float32Array(n), r = s.len * 0.62;
    for (let i = 0; i < n; i++) { // a Fibonacci sphere: even dots, a hex-like weave
      const y = 1 - (2 * i + 1) / n, rr = Math.sqrt(1 - y * y), a = i * 2.399963;
      p.set([Math.cos(a) * rr * r, y * r * 0.55, Math.sin(a) * rr * r], i * 3);
    }
    const g = new THREE.BufferGeometry(), c = new Float32Array(n * 3), sz = new Float32Array(n).fill(3);
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aCol', new THREE.BufferAttribute(c, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
    const shell = new THREE.Points(g, mat); s.root.add(shell);
    s.shield = { shell, p, glow, c, r };
  }

  const out = { hp: sides.map(() => 1), kills: [0, 0], shots: [0, 0], hits: [0, 0], alive: 0, missiles: [], beams: [] };

  // ---- a shot lands ----
  function land(ti, point, power) {
    const s = sides[ti]; if (s.down > 0) return;
    out.hits[ti]++;
    const W = WEAPONS[s.kind];
    if (s.shield) { // the shield flares round the spot and takes part of it
      const loc = s.root.worldToLocal(point.clone()).setLength(s.shield.r);
      for (let i = 0; i < s.shield.glow.length; i++) {
        const dx = s.shield.p[i * 3] - loc.x, dy = s.shield.p[i * 3 + 1] - loc.y, dz = s.shield.p[i * 3 + 2] - loc.z;
        s.shield.glow[i] = Math.min(2.5, s.shield.glow[i] + 2.2 * Math.exp(-(dx * dx + dy * dy + dz * dz) / (s.len * 0.12)));
      }
      power *= 1 - W.shield;
    }
    for (let i = 0; i < 160; i++) spawn(point, dir3().multiplyScalar(4 + Math.random() * 18), i % 3 ? HOT : sides[1 - ti].color, 0.5 + Math.random() * 0.7, 3 + Math.random() * 3, 2.5); // sparks
    for (let i = 0; i < 12; i++) spawn(point, dir3().multiplyScalar(0.5), WHITE, 0.18, 14, 0); // the flash
    const n = dir3(), u = V().crossVectors(n, Math.abs(n.y) < 0.9 ? V().set(0, 1, 0) : V().set(1, 0, 0)).normalize(), w = V().crossVectors(n, u);
    for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2; spawn(point, u.clone().multiplyScalar(Math.cos(a) * 12).addScaledVector(w, Math.sin(a) * 12), k % 2 ? WHITE : sides[1 - ti].color, 0.55, 4, 2.5); } // the shock ring
    s.hp = Math.max(0, s.hp - power);
    if (s.hp <= 0) burst(ti);
  }

  // ---- the end: the ship bursts into dots, and comes back a while later ----
  function burst(ti) {
    const s = sides[ti], c = centre(s); out.kills[1 - ti]++;
    s.root.updateMatrixWorld(true);
    const d = s.dots, m = s.root.matrixWorld, p = V(), step = Math.max(1, Math.floor(d.length / 3 / 2500));
    for (let i = 0; i < d.length / 3; i += step) {
      p.set(d[i * 3], d[i * 3 + 1], d[i * 3 + 2]).applyMatrix4(m);
      spawn(p, p.clone().sub(c).normalize().multiplyScalar(3 + Math.random() * 10).add(dir3().multiplyScalar(2)), Math.random() < 0.3 ? HOT : s.color, 1.4 + Math.random() * 1.4, 4, 0.6);
    }
    for (let i = 0; i < 700; i++) spawn(c, dir3().multiplyScalar(6 + Math.random() * 30), i % 2 ? HOT : WHITE, 0.6 + Math.random() * 0.8, 4 + Math.random() * 4, 1.5);
    for (let i = 0; i < 20; i++) spawn(c, dir3().multiplyScalar(0.5), WHITE, 0.3, 40, 0); // the flash
    s.root.visible = false; s.down = 2.6;
  }

  // ---- each kind's weapon ----
  function fire(si) {
    const s = sides[si], t = sides[1 - si]; out.shots[si]++;
    if (s.kind === 'darts') { // six homing missiles off both sides, curving in
      for (let k = 0; k < 6; k++) {
        const from = at(s, (k % 2 ? 1 : -1) * s.len * 0.25, rnd(0.4), s.len * (0.1 - k * 0.04)), to = centre(t).add(dir3().multiplyScalar(t.len * 0.25));
        const ctrl = from.clone().lerp(to, 0.4).add(dir3().multiplyScalar(s.len * 1.2)).addScaledVector(V().set(0, 1, 0), s.len * 0.4 * (k % 3 - 1));
        out.missiles.push({ from, ctrl, to, t: -k * 0.08, dur: 1.1 + Math.random() * 0.3, ti: 1 - si, power: WEAPONS.darts.power, col: s.color });
      }
    } else if (s.kind === 'lance') out.beams.push({ si, t: 0, charge: 1.0, fire: 0.75, landed: false });
    else { // ward: three quick bolts
      for (let k = 0; k < 3; k++) { const from = nose(s); out.missiles.push({ from, ctrl: from.clone().lerp(centre(t), 0.5), to: centre(t).add(dir3().multiplyScalar(t.len * 0.2)), t: -k * 0.18, dur: 0.45, ti: 1 - si, power: WEAPONS.ward.power, col: s.color, bolt: true }); }
    }
  }

  const qb = (m, f) => { const a = 1 - f; return V().copy(m.from).multiplyScalar(a * a).addScaledVector(m.ctrl, 2 * a * f).addScaledVector(m.to, f * f); };
  function update(dt) {
    DT = dt;
    for (const s of sides) s.root.updateMatrixWorld(true);
    // engines: two streams of dots off the back of every ship that is still there
    for (const s of sides) {
      if (s.down > 0) { s.down -= dt; if (s.down <= 0) { s.root.visible = true; s.hp = 1; } continue; }
      const back = forward(s).multiplyScalar(-1);
      for (let k = 0, n = many(500, DT); k < n; k++) {
        const e = at(s, (k % 2 ? 1 : -1) * s.len * 0.07, rnd(s.len * 0.03), -s.len * 0.47);
        spawn(e, back.clone().multiplyScalar(8 + Math.random() * 6).add(dir3().multiplyScalar(0.8)), k % 4 ? s.color : WHITE, 0.4 + Math.random() * 0.4, 3, 1);
      }
      s.timer -= dt; if (s.timer <= 0 && sides[1 - (sides.indexOf(s))].down <= 0) { fire(sides.indexOf(s)); s.timer = WEAPONS[s.kind].every * (0.85 + Math.random() * 0.3); }
      if (s.shield) { // the shell: faint, flaring where hit, fading back
        const { glow, c } = s.shield, base = 0.22;
        for (let i = 0; i < glow.length; i++) { glow[i] *= Math.exp(-dt * 2.2); const g = base + glow[i]; c[i * 3] = s.color.r * g; c[i * 3 + 1] = s.color.g * g; c[i * 3 + 2] = s.color.b * g; }
        s.shield.shell.geometry.attributes.aCol.needsUpdate = true;
      }
    }
    // missiles and bolts
    for (const m of out.missiles) {
      m.t += dt; if (m.t < 0) continue;
      const f = Math.min(1, m.t / m.dur), p = qb(m, f);
      spawn(p, dir3().multiplyScalar(0.3), WHITE, 0.08, m.bolt ? 9 : 7, 0); spawn(p, V(), m.col, 0.12, m.bolt ? 14 : 10, 0); // the head and its glow
      if (!m.bolt) for (let k = 0, n = many(260, DT); k < n; k++) spawn(p, dir3().multiplyScalar(0.8), k % 3 ? SMOKE : m.col, 0.8 + Math.random() * 0.5, 3, 0.5); // the smoke
      else for (let k = 0, n = many(200, DT); k < n; k++) spawn(p, dir3().multiplyScalar(0.3), m.col, 0.25, 4, 0);
      if (f >= 1) { m.done = true; land(m.ti, p, m.power); }
    }
    out.missiles = out.missiles.filter((m) => !m.done);
    // lances: dots drawn into the nose, then a wavy stream that lands as a ring
    for (const b of out.beams) {
      const s = sides[b.si], t = sides[1 - b.si], n = nose(s); b.t += dt;
      if (s.down > 0) { b.done = true; continue; }
      if (b.t < b.charge) {
        for (let k = 0, m = many(700, DT); k < m; k++) { const o = dir3().multiplyScalar(s.len * 0.4 * (0.6 + Math.random() * 0.4)); spawn(n.clone().add(o), o.clone().multiplyScalar(-1 / 0.35), k % 3 ? s.color : WHITE, 0.35, 3, 0); }
        spawn(n, V(), s.color, 0.06, 6 + 30 * b.t / b.charge, 0); // the glow grows at the nose
      } else if (b.t < b.charge + b.fire) {
        const to = centre(t), d = to.clone().sub(n), L = d.length(), u = V().crossVectors(d, V().set(0, 1, 0)).normalize(), w = V().crossVectors(d, u).normalize();
        for (let k = 0, m = many(6000, DT); k < m; k++) {
          const f = Math.random(), ph = f * L * 0.9 - b.t * 30, amp = Math.sin(f * Math.PI) * s.len * 0.06;
          const p = n.clone().addScaledVector(d, f).addScaledVector(u, Math.sin(ph) * amp).addScaledVector(w, Math.cos(ph) * amp);
          spawn(p, dir3().multiplyScalar(0.5), k % 4 ? s.color : WHITE, 0.14, k % 4 ? 4 : 6, 0);
        }
        if (!b.landed && b.t > b.charge + 0.15) { b.landed = true; land(1 - b.si, to.clone().addScaledVector(d, -t.len * 0.3 / L), WEAPONS.lance.power); }
      } else b.done = true;
    }
    out.beams = out.beams.filter((b) => !b.done);
    // move and fade every dot
    let alive = 0;
    for (let i = 0; i < MAX; i++) {
      if (life[i] <= 0) { size[i] = 0; continue; }
      life[i] -= dt; alive++;
      const k = Math.max(0, life[i] / max[i]), dd = Math.exp(-drag[i] * dt);
      vel[i * 3] *= dd; vel[i * 3 + 1] *= dd; vel[i * 3 + 2] *= dd;
      pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      col[i * 3] = base[i * 3] * k; col[i * 3 + 1] = base[i * 3 + 1] * k; col[i * 3 + 2] = base[i * 3 + 2] * k;
      if (life[i] <= 0) size[i] = 0;
    }
    out.alive = alive;
    for (const a of ['position', 'aCol', 'aSize']) geo.attributes[a].needsUpdate = true;
    sides.forEach((s, i) => { out.hp[i] = s.hp; });
  }

  return Object.assign(out, {
    update,
    setScale(v) { mat.uniforms.uScale.value = v; },
    dispose() { scene.remove(cloud); geo.dispose(); mat.dispose(); for (const s of sides) if (s.shield) { s.root.remove(s.shield.shell); s.shield.shell.geometry.dispose(); } },
  });
}
