// The vault, the galaxy core's boss (docs/lms/galaxy.md: "the vault is the boss"), in 3D
// dots after the core boss mock-up (docs/mocks/lms/galaxy-titans.jpg): "A D20 the size of a
// moon. When it wakes, its twenty faces swing out like armour plates and fire from the gaps;
// inside turn a D12, a D8 and the white core you have to hit." Crisp, evenly spaced dots that
// draw the edges, faint dots filling the plates, nearer dots brighter, dashed orbit rings
// with gold dashes running round them. Used by the story scene (games/scene.html).
//
//   const v = createVault({ radius })   v.root: a THREE.Group to place
//   v.update(t, { open, flare })        open 0 (asleep) .. 1 (plates out); flare: a plate index
//                                       hit just now (it flashes white and swings further)
//   v.dots                              its dots at rest, in root space (a burst uses them)
//   v.wear(model)                       its textured model (src/builds/models/vault/, tools/blender/vault.py) instead of the dots of
//                                       its plates, cage and crystal: nodes Plate-0 .. 19 in the order of `faces`, Cage-0, Heart-0
//   v.count, v.setScale(px)             how many dots; the drawing height in px
import * as THREE from 'three';
import { RUN, runVaultLights } from './vault-lights.js';
import { createVaultBeams } from './vault-beams.js';

const GOLD = [1, 0.78, 0.36], CREAM = [1, 0.95, 0.82], WHITE = [1, 1, 1], ROSE = [1, 0.31, 0.64], LILAC = [0.7, 0.53, 0.92], FILL = [0.42, 0.48, 0.7];

// faces of a solid as triangles of THREE.Vector3 (radius 1)
function trianglesOf(geo) {
  const p = geo.attributes.position, out = [];
  for (let i = 0; i < p.count; i += 3) out.push([0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, i + k)));
  return out;
}
// the edges of a solid (each once), keeping only those keep(a, b) likes
function edgesOf(geo, keep = () => true) {
  const seen = new Set(), out = [], key = (v) => v.toArray().map((x) => x.toFixed(4)).join();
  for (const tri of trianglesOf(geo)) for (let k = 0; k < 3; k++) {
    const a = tri[k], b = tri[(k + 1) % 3], id = [key(a), key(b)].sort().join('|');
    if (!seen.has(id) && keep(a, b)) { seen.add(id); out.push([a, b]); }
  }
  return out;
}

export function createVault({ radius = 10 } = {}) {
  const R = radius, step = R * 0.022;
  // every dot: rest place, colour, size, and what it belongs to
  const rest = [], col = [], size = [], part = [], plate = [];
  const add = (v, c, s, p, f = -1) => { rest.push(v.x, v.y, v.z); col.push(...c); size.push(s); part.push(p); plate.push(f); };
  const line = (a, b, c, s, p, f, gap = 1) => { const n = Math.max(1, Math.round(a.distanceTo(b) / step)); for (let i = 0; i <= n; i++) if (i % gap === 0) add(a.clone().lerp(b, i / n), c, s, p, f); };

  // the D20: twenty plates, each its own three edges (bright) and a faint fill, so each can swing out alone
  const faces = trianglesOf(new THREE.IcosahedronGeometry(R, 0));
  const normals = faces.map((t) => t[0].clone().add(t[1]).add(t[2]).normalize());
  faces.forEach((t, f) => {
    const c = t[0].clone().add(t[1]).add(t[2]).divideScalar(3), shrink = (v) => c.clone().lerp(v, 0.96); // a gap between the plates
    const [a, b, d] = t.map(shrink);
    line(a, b, f % 3 ? CREAM : GOLD, 1.5, 0, f); line(b, d, CREAM, 1.5, 0, f); line(d, a, CREAM, 1.5, 0, f);
    for (let u = 0.12; u < 1; u += 0.1) for (let w = 0.12; u + w < 0.95; w += 0.1) add(a.clone().multiplyScalar(1 - u - w).add(b.clone().multiplyScalar(u)).add(d.clone().multiplyScalar(w)), FILL, 0.8, 0, f);
  });
  // the D12, gold, and the D8, rose, turning inside; the white core
  for (const [a, b] of edgesOf(new THREE.DodecahedronGeometry(R * 0.52, 0), (a, b) => a.distanceTo(b) < R * 0.52 * 0.75)) line(a, b, GOLD, 1.4, 1);
  const d8 = new THREE.OctahedronGeometry(R * 0.32, 0);
  for (const [a, b] of edgesOf(d8)) line(a, b, ROSE, 1.3, 2);
  for (const t of trianglesOf(d8)) for (let u = 0.1; u < 1; u += 0.14) for (let w = 0.1; u + w < 0.95; w += 0.14) add(t[0].clone().multiplyScalar(1 - u - w).add(t[1].clone().multiplyScalar(u)).add(t[2].clone().multiplyScalar(w)), ROSE.map((x) => x * 0.55), 0.9, 2);
  const CORE = 700;
  for (let i = 0; i < CORE; i++) { const y = 1 - (i + 0.5) / CORE * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; add(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(R * 0.15), WHITE, 1.6, 3); }
  // two orbit rings round it, tilted, lilac with gold dashes that run round
  const RINGS = [[1.55, 0.35, 0.2], [1.38, -0.25, 1.4]];
  for (const [k] of RINGS) for (let i = 0, n = Math.round(Math.PI * 2 * R * k / (step * 1.6)); i < n; i++) { const a = i / n * Math.PI * 2; add(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(R * k), i % 9 < 3 ? GOLD : LILAC, i % 9 < 3 ? 1.2 : 0.8, 4 + (k === RINGS[1][0] ? 1 : 0), i / n); }

  const count = size.length, R0 = new Float32Array(rest), C0 = new Float32Array(col);
  const pos = new Float32Array(R0), c = new Float32Array(C0);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aCol', new THREE.BufferAttribute(c, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('aSize', new THREE.BufferAttribute(new Float32Array(size), 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 400 }, uNear: { value: 60 } },
    vertexShader: `uniform float uScale, uNear; attribute vec3 aCol; attribute float aSize; varying vec3 vCol;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        vCol = aCol * clamp(uNear / -mv.z, 0.5, 1.6); gl_PointSize = max(1.0, aSize * uScale * 0.26 / -mv.z); }`,
    fragmentShader: `varying vec3 vCol; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard;
      vec3 c = vCol * 1.4 * exp(-d * 4.0); gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0)); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat); points.frustumCulled = false;
  const root = new THREE.Group(); root.add(points);
  let worn = null; // its model: { plates: [{ o, at, mat }], shell, cage, heart }
  const glow = new Float32Array(20); // each plate's flash after a hit
  const v = new THREE.Vector3(), tilt = RINGS.map(([, x, z]) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(x, 0, z)));
  let last = 0;

  function update(t, { open = 1, flare = -1 } = {}) {
    const dt = Math.min(0.1, Math.max(0, t - last)); last = t;
    for (let f = 0; f < 20; f++) glow[f] = Math.max(0, glow[f] - dt * 1.6);
    if (flare >= 0) glow[flare % 20] = 1;
    const spin = [new THREE.Matrix4().makeRotationY(t * 0.12), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(t * 0.3, t * 0.45, 0)), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-t * 0.5, -t * 0.35, t * 0.2))];
    for (let i = 0; i < count; i++) {
      const p = part[i]; if (worn && p < 3) continue;
      v.set(R0[i * 3], R0[i * 3 + 1], R0[i * 3 + 2]);
      let k = 1;
      if (p === 0) { // a plate: out along its normal, breathing, further and white when hit
        const f = plate[i], n = normals[f], out = R * (0.22 * open * (0.75 + 0.25 * Math.sin(t * 1.3 + f * 1.7)) + 0.12 * glow[f]);
        v.addScaledVector(n, out).applyMatrix4(spin[0]); k = 1 + glow[f] * 1.4;
        c[i * 3] = C0[i * 3] + (1 - C0[i * 3]) * glow[f]; c[i * 3 + 1] = C0[i * 3 + 1] + (1 - C0[i * 3 + 1]) * glow[f]; c[i * 3 + 2] = C0[i * 3 + 2] + (1 - C0[i * 3 + 2]) * glow[f];
        c[i * 3] *= k; c[i * 3 + 1] *= k; c[i * 3 + 2] *= k;
      } else if (p === 1) v.applyMatrix4(spin[1]);
      else if (p === 2) v.applyMatrix4(spin[2]);
      else if (p === 3) v.multiplyScalar(1 + 0.06 * Math.sin(t * 3)); // the core breathes
      else { // the rings: the gold dashes run round
        const ring = p - 4, a = (plate[i] + t * (ring ? -0.04 : 0.03)) * Math.PI * 2, r = R * RINGS[ring][0];
        v.set(Math.cos(a) * r, 0, Math.sin(a) * r).applyMatrix4(tilt[ring]);
      }
      pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
    }
    if (worn) {
      worn.run.value += dt * (RUN.calm + (RUN.awake - RUN.calm) * open); // the lights in its seams run faster when it is awake
      worn.shell.setRotationFromMatrix(spin[0]); worn.cage.setRotationFromMatrix(spin[1]); worn.heart.setRotationFromMatrix(spin[2]);
      worn.plates.forEach((p, f) => { p.o.position.copy(p.at).addScaledVector(normals[f], 0.22 * open * (0.75 + 0.25 * Math.sin(t * 1.3 + f * 1.7)) + 0.12 * glow[f]); p.mat.emissiveIntensity = p.lit * (1 + glow[f] * 3); worn.lights.flash[f].value = glow[f]; });
      worn.beams.open.value = open; worn.beams.flash.set(glow); // light out of its gaps
    }
    geo.attributes.position.needsUpdate = true; geo.attributes.aCol.needsUpdate = true;
  }
  function wear(model) {
    const run = { value: 0 }, lights = runVaultLights(model, run), beams = createVaultBeams(run);
    const body = new THREE.Group(), [shell, cage, heart] = [0, 1, 2].map(() => new THREE.Group()), plates = []; body.scale.setScalar(R); body.add(shell, cage, heart);
    for (const o of [...model.children]) {
      const f = /^Plate-(\d+)$/.exec(o.name); (f ? shell : o.name.startsWith('Cage') ? cage : heart).add(o);
      const m = o.isMesh ? o : o.getObjectByProperty('isMesh', true);
      if (f) { const mat = m.material; plates[+f[1]] = { o, at: o.position.clone(), mat, lit: mat.emissiveIntensity }; }
      else if (o.name.startsWith('Heart')) { m.material = m.material.clone(); Object.assign(m.material, { transparent: true, opacity: 0.6, depthWrite: false }); } // the white core shines through it
    }
    if (plates.filter(Boolean).length !== 20) throw new Error('the Vault\'s model has not its twenty plates');
    geo.attributes.aSize.array.forEach((_, i, a) => { if (part[i] < 3) { a[i] = 0; pos[i * 3 + 1] = 1e6; } }); geo.attributes.aSize.needsUpdate = true;
    shell.add(beams.mesh); root.add(body); worn = { plates, shell, cage, heart, run, lights, beams }; points.renderOrder = 1;
    update(last, { open: 0 });
  }
  update(0, { open: 0 });
  return { root, dots: R0, count, update, wear, get worn() { return worn; }, setScale(px, near) { mat.uniforms.uScale.value = px; if (near) mat.uniforms.uNear.value = near; }, plates: 20, glow, dispose() { geo.dispose(); mat.dispose(); worn?.beams.dispose(); } };
}
