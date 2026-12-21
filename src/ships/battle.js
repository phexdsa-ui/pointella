// Ships in battle (docs/ships.md, "Battle"): two ships face each other and fight in a loop,
// in the style of the core boss mock-ups (docs/mocks/lms/galaxy-titans.jpg: the vault):
// crisp, evenly spaced glowing dots that draw geometry, nearer dots brighter, dashed orbit
// rings, gold and white accents, parts that turn. Last Man Standing's fleet types are the
// weapons: darts (dot arrowheads on dashed trails), lance (rings drawing in, then parallel dot
// lines round a turning helix with gold dashes running down it), ward (a D20 shell of dot
// edges round itself, its plates swinging out where it is hit, a D12 turning inside, and
// quick bolts). A hit throws orbit rings, one dashed in gold; at the end the ship comes apart
// in shells round a white core, and comes back a while later.
//
//   createBattle(scene, sides) -> { update(dt), hp, kills, shots, hits, alive, setScale, cease(si), dispose }
//   sides: [{ root, kind: 'darts'|'lance'|'ward', color: THREE.Color, len, dots: Float32Array, omni }]
//          two ships, root placed and turned to face the other (its nose is its local +z),
//          dots: its highlight dots in root space (the burst uses them); omni: it fires all
//          round (a boss), not only ahead.
//   Shots come in bursts (Phex: "the shots need to be in bursts and cant last when the ships
//   turn away"): darts in two salvos, a lance in three short pulses, a ward in three bolts.
//   A ship only fires at what is ahead of its nose, and a lance breaks off when it turns away;
//   cease(si) stops a side's fire at once (running away).
import * as THREE from 'three';

export const WEAPONS = Object.freeze({
  darts: { name: 'Darts', every: 2.8, power: 0.07 },
  lance: { name: 'Lances', every: 4.2, power: 0.2, pulses: 3, pulse: 0.14, pause: 0.12 }, // power over all its pulses
  ward: { name: 'Wards', every: 3.2, power: 0.05, shield: 0.5 }, // a ward's shield takes half of each hit
});

const MAX = 24000; // dots alive at once
const GOLD = new THREE.Color(1, 0.8, 0.38), WHITE = new THREE.Color(1, 1, 1);

// crisp round dots, added up, nearer ones brighter (as in the core boss mock-ups)
function dotMaterial() {
  return new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 400 }, uNear: { value: 40 } },
    vertexShader: `uniform float uScale, uNear; attribute vec3 aCol; attribute float aSize; varying vec3 vCol;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        vCol = aCol * clamp(uNear / -mv.z, 0.45, 1.7);
        gl_PointSize = aSize <= 0.0 ? 0.0 : max(1.2, aSize * uScale * 0.16 / -mv.z); }`,
    fragmentShader: `varying vec3 vCol; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard;
      vec3 c = vCol * 1.5 * exp(-d * 4.5); gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0)); }`, // alpha by brightness: faint dots must not darken the sky behind the canvas
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

// the edges of a solid, radius 1, as pairs of vectors (faces given as triangles)
function edgesOf(geo, keep = () => true) {
  const p = geo.attributes.position, seen = new Set(), out = [];
  const key = (v) => v.toArray().map((x) => x.toFixed(4)).join();
  for (let i = 0; i < p.count; i += 3) for (let k = 0; k < 3; k++) {
    const a = new THREE.Vector3().fromBufferAttribute(p, i + k), b = new THREE.Vector3().fromBufferAttribute(p, i + (k + 1) % 3);
    const id = [key(a), key(b)].sort().join('|');
    if (!seen.has(id) && keep(a, b)) { seen.add(id); out.push([a, b]); }
  }
  return out;
}
const D20 = edgesOf(new THREE.IcosahedronGeometry(1, 0));
const D12 = edgesOf(new THREE.DodecahedronGeometry(1, 0), (a, b) => a.distanceTo(b) < 0.75); // the pentagons' edges, not the triangles' diagonals

export function createBattle(scene, sides) {
  const mat = dotMaterial();
  // ---- the dot pool: one Points, filled from the front, oldest overwritten ----
  const pos = new Float32Array(MAX * 3), vel = new Float32Array(MAX * 3), col = new Float32Array(MAX * 3), base = new Float32Array(MAX * 3);
  const life = new Float32Array(MAX), max = new Float32Array(MAX), size = new Float32Array(MAX), drag = new Float32Array(MAX);
  let head = 0, DT = 1 / 60, T = 0;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1).setUsage(THREE.DynamicDrawUsage));
  const cloud = new THREE.Points(geo, mat); cloud.frustumCulled = false; scene.add(cloud);
  const V = () => new THREE.Vector3(), ZERO = new THREE.Vector3();
  const spawn = (p, v, c, t, s, dr = 0) => {
    const i = head; head = (head + 1) % MAX;
    pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; vel[i * 3] = v.x; vel[i * 3 + 1] = v.y; vel[i * 3 + 2] = v.z;
    base[i * 3] = c.r; base[i * 3 + 1] = c.g; base[i * 3 + 2] = c.b; life[i] = t; max[i] = t; size[i] = s; drag[i] = dr;
  };
  const rnd = (a = 1) => (Math.random() * 2 - 1) * a;
  const dir3 = () => V().set(rnd(), rnd(), rnd()).normalize();
  const now = () => 1.5 * DT + 0.001; // drawn for this frame only: shapes that move are drawn anew each frame
  // a straight line of evenly spaced dots; dash [on, period] leaves gaps that run along by `run`
  const line = (a, b, step, c, s, t = now(), dash = null, run = 0) => {
    const d = V().subVectors(b, a), L = d.length(), n = Math.max(1, Math.floor(L / step)), p = V();
    for (let i = 0; i <= n; i++) {
      if (dash && ((i / n * L - run) % dash[1] + dash[1]) % dash[1] > dash[0]) continue;
      spawn(p.copy(a).addScaledVector(d, i / n), ZERO, c, t, s);
    }
  };
  // a ring of n evenly spaced dots round c across axis n0, growing at speed; dash: every other run of dash/2 dots left out
  const ring = (c, n0, r, n, colr, s, t, speed = 0, dash = 0, turn = 0) => {
    const u = V().crossVectors(n0, Math.abs(n0.y) < 0.9 ? V().set(0, 1, 0) : V().set(1, 0, 0)).normalize(), w = V().crossVectors(n0, u), d = V(), p = V();
    for (let k = 0; k < n; k++) {
      if (dash && k % dash >= dash / 2) continue;
      const a = k / n * Math.PI * 2 + turn; d.copy(u).multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a));
      spawn(p.copy(c).addScaledVector(d, r), d.clone().multiplyScalar(speed), colr, t, s);
    }
  };

  // ---- where things are on a ship ----
  const at = (s, x, y, z) => V().set(x, y, z).applyMatrix4(s.root.matrixWorld);
  const nose = (s) => at(s, 0, 0, s.len * 0.5);
  const centre = (s) => at(s, 0, 0, 0);
  const forward = (s) => V().set(0, 0, 1).transformDirection(s.root.matrixWorld);
  const muzzle = (s, t) => (s.omni ? centre(s).add(centre(t).sub(centre(s)).normalize().multiplyScalar(s.len * 0.5)) : nose(s)); // a boss fires from its side facing the target
  const aims = (s, t) => s.omni || forward(s).dot(centre(t).sub(nose(s)).normalize()) > 0.5; // the target is ahead of its nose

  // ---- a ward's shield: a D20 of dot edges round it, a D12 turning inside, one Points in its root ----
  for (const s of sides) {
    s.hp = 1; s.down = 0; s.timer = 0.6 + Math.random(); s.trail = 0;
    if (s.kind !== 'ward') continue;
    const R = s.len * 0.62, pts = [], kind = [];
    const edgeDots = (edges, r, k) => { for (const [a, b] of edges) { const n = Math.ceil(a.distanceTo(b) * r / 0.16); for (let i = 0; i <= n; i++) { pts.push(a.clone().lerp(b, i / n).multiplyScalar(r)); kind.push(k); } } };
    edgeDots(D20, R, 0); edgeDots(D12, R * 0.55, 1);
    const n = pts.length, rest = new Float32Array(n * 3), p = new Float32Array(n * 3), c = new Float32Array(n * 3), sz = new Float32Array(n), glow = new Float32Array(n);
    pts.forEach((v, i) => { v.y *= 0.6; rest.set(v.toArray(), i * 3); sz[i] = kind[i] ? 1.4 : 1.8; }); // flattened to the ship's shape
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aCol', new THREE.BufferAttribute(c, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
    const shell = new THREE.Points(g, mat); shell.frustumCulled = false; s.root.add(shell);
    s.shield = { shell, rest, p, c, glow, kind, R };
  }

  const out = { hp: sides.map(() => 1), kills: [0, 0], shots: [0, 0], hits: [0, 0], alive: 0, missiles: [], beams: [] };

  // ---- a shot lands: orbit rings, one dashed in gold, a white point, a few sparks ----
  function land(ti, point, power) {
    const s = sides[ti]; if (s.down > 0) return;
    out.hits[ti]++;
    const by = sides[1 - ti].color, n = dir3();
    if (s.shield) { // the plates round the spot swing out and flare, and the shield takes part of it
      const loc = s.root.worldToLocal(point.clone()), { rest, glow } = s.shield;
      for (let i = 0; i < glow.length; i++) {
        const dx = rest[i * 3] - loc.x, dy = rest[i * 3 + 1] - loc.y, dz = rest[i * 3 + 2] - loc.z;
        glow[i] = Math.min(1.6, glow[i] + 1.6 * Math.exp(-(dx * dx + dy * dy + dz * dz) / (s.len * s.len * 0.04)));
      }
      power *= 1 - WEAPONS.ward.shield;
    }
    ring(point, n, 0.2, 64, WHITE, 1.6, 0.5, 10);
    ring(point, n, 0.2, 48, by, 1.4, 0.65, 6.5);
    ring(point, dir3(), 0.2, 72, GOLD, 1.3, 0.8, 4, 8);
    for (let i = 0; i < 9; i++) spawn(point, dir3().multiplyScalar(0.4), WHITE, 0.16, 5, 0);
    for (let i = 0; i < 30; i++) spawn(point, dir3().multiplyScalar(5 + Math.random() * 9), i % 2 ? GOLD : by, 0.4 + Math.random() * 0.3, 1.3, 2);
    s.hp = Math.max(0, s.hp - power);
    if (s.hp <= 0) burst(ti);
  }

  // ---- the end: the ship comes apart in shells round a white core, and comes back later ----
  function burst(ti) {
    const s = sides[ti], c = centre(s); out.kills[1 - ti]++;
    s.root.updateMatrixWorld(true);
    const d = s.dots, m = s.root.matrixWorld, p = V(), step = Math.max(1, Math.floor(d.length / 3 / 3000)), SH = [5, 9, 14];
    for (let i = 0, k = 0; i < d.length / 3; i += step, k++) { // three shells: each dot flies out at one of three speeds
      p.set(d[i * 3], d[i * 3 + 1], d[i * 3 + 2]).applyMatrix4(m);
      spawn(p, p.clone().sub(c).normalize().multiplyScalar(SH[k % 3]), k % 7 ? s.color : GOLD, 1.8, 1.6, 0.4);
    }
    for (let i = 0; i < 500; i++) { // the white core: a sphere of even dots, growing
      const y = 1 - (2 * i + 1) / 500, r = Math.sqrt(1 - y * y), a = i * 2.399963, v = V().set(Math.cos(a) * r, y, Math.sin(a) * r);
      spawn(c.clone().addScaledVector(v, 0.3), v.multiplyScalar(3), WHITE, 1.0, 1.6, 0.6);
    }
    for (let k = 0; k < 3; k++) ring(c, dir3(), 0.5, 96, k ? GOLD : WHITE, 1.6, 1.4, 9 + k * 4, k === 1 ? 12 : 0);
    for (let i = 0; i < 14; i++) spawn(c, dir3().multiplyScalar(0.3), WHITE, 0.35, 16, 0);
    s.root.visible = false; s.down = 2.8;
  }

  // ---- each kind's weapon ----
  function fire(si) {
    const s = sides[si], t = sides[1 - si]; out.shots[si]++;
    if (s.kind === 'darts') { // six dot arrowheads off both sides, curving in on dashed trails
      const dur = 1.1 + Math.random() * 0.2; // one salvo flies together
      for (let k = 0; k < 6; k++) {
        const from = at(s, (k % 2 ? 1 : -1) * s.len * 0.25, rnd(0.4), s.len * (0.1 - k * 0.04)), to = centre(t).add(dir3().multiplyScalar(t.len * 0.25));
        const ctrl = from.clone().lerp(to, 0.4).add(dir3().multiplyScalar(s.len * 1.2)).addScaledVector(V().set(0, 1, 0), s.len * 0.4 * (k % 3 - 1));
        out.missiles.push({ from, ctrl, to, t: -(k % 3) * 0.06 - (k < 3 ? 0 : 0.45), dur: dur + (k % 3) * 0.02, ti: 1 - si, si, power: WEAPONS.darts.power, col: s.color, last: null }); // two salvos of three
      }
    } else if (s.kind === 'lance') out.beams.push({ si, t: 0, charge: 0.7, landed: 0 });
    else { // ward: three quick bolts
      for (let k = 0; k < 3; k++) { const from = muzzle(s, t); out.missiles.push({ from, ctrl: from.clone().lerp(centre(t), 0.5), to: centre(t).add(dir3().multiplyScalar(t.len * 0.2)), t: -k * 0.18, dur: 0.45, ti: 1 - si, si, power: WEAPONS.ward.power, col: s.color, bolt: true, last: null }); }
    }
  }

  const qb = (m, f) => { const a = 1 - f; return V().copy(m.from).multiplyScalar(a * a).addScaledVector(m.ctrl, 2 * a * f).addScaledVector(m.to, f * f); };
  function update(dt) {
    DT = dt; T += dt;
    for (const s of sides) s.root.updateMatrixWorld(true);
    for (const [si, s] of sides.entries()) {
      if (s.down > 0) { s.down -= dt; if (s.down <= 0) { s.root.visible = true; s.hp = 1; } continue; }
      // engines: two dashed streams, a dot every 1/40 s, so they lie evenly spaced
      s.trail += dt;
      while (s.trail > 1 / 40) {
        s.trail -= 1 / 40;
        const back = forward(s).multiplyScalar(-10);
        for (const x of [-1, 1]) spawn(at(s, x * s.len * 0.07, 0, -s.len * 0.47), back, s.color, 0.6, 1.5, 0);
        spawn(at(s, 0, 0, -s.len * 0.47), back, WHITE, 0.25, 1.2, 0);
      }
      s.timer -= dt;
      if (s.timer <= 0 && sides[1 - si].down <= 0) { if (aims(s, sides[1 - si])) { fire(si); s.timer = WEAPONS[s.kind].every * (0.85 + Math.random() * 0.3); } else s.timer = 0.3; } // nothing ahead: look again soon
      if (s.shield) { // the D20: faint, its plates swung out and bright where hit, settling back; the D12 turns
        const { rest, p, c, glow, kind } = s.shield, a = T * 0.6, ca = Math.cos(a), sa = Math.sin(a);
        for (let i = 0; i < glow.length; i++) {
          glow[i] *= Math.exp(-dt * 2.4);
          let x = rest[i * 3], y = rest[i * 3 + 1], z = rest[i * 3 + 2];
          if (kind[i]) { const nx = x * ca - z * sa; z = x * sa + z * ca; x = nx; } // the inner D12 turns
          else { const o = 1 + glow[i] * 0.35; x *= o; y *= o; z *= o; } // plates swing out
          p[i * 3] = x; p[i * 3 + 1] = y; p[i * 3 + 2] = z;
          const g = (kind[i] ? 0.35 : 0.3) + glow[i], cc = kind[i] ? GOLD : s.color, wt = Math.min(1, glow[i]);
          c[i * 3] = (cc.r + (1 - cc.r) * wt) * g; c[i * 3 + 1] = (cc.g + (1 - cc.g) * wt) * g; c[i * 3 + 2] = (cc.b + (1 - cc.b) * wt) * g;
        }
        s.shield.shell.geometry.attributes.position.needsUpdate = true; s.shield.shell.geometry.attributes.aCol.needsUpdate = true;
      }
    }
    // darts and bolts: a chevron of dots pointing where it flies, and a dashed trail left behind
    for (const m of out.missiles) {
      m.t += dt; if (m.t < 0) continue;
      const f = Math.min(1, m.t / m.dur), p = qb(m, f), d = qb(m, Math.min(1, f + 0.02)).sub(p).normalize();
      const side = V().crossVectors(d, V().set(0, 1, 0)).normalize(), L = m.bolt ? 0.9 : 0.6;
      line(p.clone().addScaledVector(d, -L), p, 0.12, WHITE, 1.4);
      if (!m.bolt) for (const x of [-1, 1]) line(p.clone().addScaledVector(d, -L).addScaledVector(side, x * 0.35), p, 0.12, m.col, 1.3);
      if (m.last) { const gap = m.bolt ? 0.25 : 0.32; let q = m.last.distanceTo(p); while (q > gap) { m.last.lerp(p, gap / q); spawn(m.last, ZERO, m.col, m.bolt ? 0.3 : 0.7, 1.2, 0); q = m.last.distanceTo(p); } } else m.last = p.clone();
      if (f >= 1) { m.done = true; land(m.ti, p, m.power); }
    }
    out.missiles = out.missiles.filter((m) => !m.done);
    // lances: rings drawing in round the nose, then parallel dot lines round a turning helix, gold dashes running down it
    for (const b of out.beams) {
      const s = sides[b.si], t = sides[1 - b.si], n = muzzle(s, t), fw = s.omni ? centre(t).sub(n).normalize() : forward(s); b.t += dt;
      if (s.down > 0 || t.down > 0 || !aims(s, t)) { b.done = true; continue; } // it turned away: the lance breaks off
      const W = WEAPONS.lance, every = W.pulse + W.pause, k = Math.floor((b.t - b.charge) / every), on = b.t >= b.charge && (b.t - b.charge) - k * every < W.pulse;
      if (b.t < b.charge) {
        const k = b.t / b.charge;
        for (let r = 0; r < 3; r++) ring(n, fw, s.len * (0.5 - 0.12 * r) * (1 - k) + 0.15, 40, r === 1 ? GOLD : s.color, 1.4, now(), 0, r === 1 ? 8 : 0, T * (r % 2 ? 3 : -3));
        for (let i = 0; i < 4; i++) spawn(n, dir3().multiplyScalar(0.2), WHITE, now(), 3 + 9 * k, 0); // the core point grows
      } else if (k < W.pulses && (on || b.landed <= k)) { // a short pulse (drawn at least one frame, even when a long frame steps over it)
        const to = centre(t), d = V().subVectors(to, n), L = d.length(), dn = d.clone().normalize();
        const u = V().crossVectors(dn, V().set(0, 1, 0)).normalize(), w = V().crossVectors(dn, u), R = s.len * 0.05, tw = T * 9;
        line(n, to, 0.14, WHITE, 1.6); // the core line
        for (let k = 0; k < 4; k++) { const a = tw * 0.3 + k * Math.PI / 2, o = u.clone().multiplyScalar(Math.cos(a) * R * 1.6).addScaledVector(w, Math.sin(a) * R * 1.6); line(n.clone().add(o), to.clone().add(o), 0.2, s.color, 1.3); }
        for (let i = 0, N = Math.floor(L / 0.12); i <= N; i++) { const f = i / N, a = f * L * 1.4 - tw; for (const ph of [0, Math.PI]) spawn(V().copy(n).addScaledVector(d, f).addScaledVector(u, Math.cos(a + ph) * R).addScaledVector(w, Math.sin(a + ph) * R), ZERO, ph ? s.color : WHITE, now(), 1.3); } // the helix
        line(n, to, 0.18, GOLD, 2, now(), [0.6, 2.2], (b.t - b.charge) * 40); // gold dashes running to the target
        if (b.landed <= k) { const due = k + 1 - b.landed; b.landed = k + 1; land(1 - b.si, to.clone().addScaledVector(dn, -t.len * 0.3), W.power * due / W.pulses); }
      } else if (k >= W.pulses) { // done; what a long frame stepped over still lands
        if (b.landed < W.pulses) { const to = centre(t); land(1 - b.si, to.addScaledVector(V().subVectors(to, n).normalize(), -t.len * 0.3), W.power * (W.pulses - b.landed) / W.pulses); }
        b.done = true;
      }
    }
    out.beams = out.beams.filter((b) => !b.done);
    // move and fade every dot (one drawn for this frame only keeps its brightness)
    let alive = 0;
    for (let i = 0; i < MAX; i++) {
      if (life[i] <= 0) { size[i] = 0; continue; }
      life[i] -= dt; alive++;
      const fade = max[i] < 0.05 ? 1 : Math.max(0, life[i] / max[i]), dd = Math.exp(-drag[i] * dt);
      vel[i * 3] *= dd; vel[i * 3 + 1] *= dd; vel[i * 3 + 2] *= dd;
      pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      col[i * 3] = base[i * 3] * fade; col[i * 3 + 1] = base[i * 3 + 1] * fade; col[i * 3 + 2] = base[i * 3 + 2] * fade;
    }
    out.alive = alive;
    for (const a of ['position', 'aCol', 'aSize']) geo.attributes[a].needsUpdate = true;
    sides.forEach((s, i) => { out.hp[i] = s.hp; });
  }

  return Object.assign(out, {
    update,
    cease(si) { // stop this side's fire at once: no new shots, its lance off, darts not yet out stay in
      sides[si].timer = Infinity;
      out.beams = out.beams.filter((b) => b.si !== si);
      out.missiles = out.missiles.filter((m) => m.si !== si || m.t >= 0);
    },
    setScale(v, near) { mat.uniforms.uScale.value = v; if (near) mat.uniforms.uNear.value = near; },
    dispose() { scene.remove(cloud); geo.dispose(); mat.dispose(); for (const s of sides) if (s.shield) { s.root.remove(s.shield.shell); s.shield.shell.geometry.dispose(); } },
  });
}
