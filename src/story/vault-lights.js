// The lights in the seams between the Vault's plates, running live (Phex: "can the vaults edges be running lights rendered in game?
// those gold ones with the purple"): on every edge of the D20 a gold light runs from corner to corner with a tail behind it, every
// third one rose; the two plates at an edge run in step. Works on its light and its full model (src/builds/models/vault/).
//
//   const L = runVaultLights(model, time)   model: holds the nodes Plate-0 .. Plate-19 (of the size the file gives them); time: { value }
//                                           in seconds, may run faster (the scene's does as the plates open)
//   L.flash[f].value = 1                    plate f's lights brighter: it was hit
//   litAt(s, time, edge)                    the same sum in JS (tests): { rose, bright } at s (0 .. 1) along that edge
import * as THREE from 'three';

const EVERY = 3, TAIL = 4.5, REST = 0.07;   // every third light is rose; how fast a tail fades; what stays lit between two (choices)
export const RUN = Object.freeze({ calm: 0.35, awake: 1.1 });   // lights an edge and second: asleep, open (choice)
const phaseOf = (edge) => (edge * 0.37) % 1 + edge % EVERY;     // so that the edges are not all in step
export function litAt(s, time, edge) { const q = time - s + phaseOf(edge) + 9, n = Math.floor(q); return { rose: n % EVERY === 0, bright: REST + Math.exp(-TAIL * (q - n)) }; }

// each plate: from its shell's space into its own (flat on z = 0, a corner towards +y), and its three edges: which way and when
export function plateFrames() {
  const p = new THREE.IcosahedronGeometry(1, 0).attributes.position, ids = new Map(), edges = new Map(), out = [];
  const idOf = (v) => { const k = v.toArray().map((x) => x.toFixed(3) * 1 + 0).join(); if (!ids.has(k)) ids.set(k, ids.size); return ids.get(k); };
  for (let i = 0; i < p.count; i += 3) {
    const c = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, i + k)), m = c[0].clone().add(c[1]).add(c[2]).divideScalar(3), z = m.clone().normalize(), y = c[0].clone().sub(m).normalize(), x = y.clone().cross(z);
    const at = new THREE.Matrix4().makeBasis(x, y, z).setPosition(m), way = [], phase = [], edge = [];
    for (let k = 0; k < 3; k++) {   // edge k lies towards o; t runs along it
      const a = (-0.25 + k / 3) * Math.PI * 2, o = x.clone().multiplyScalar(Math.cos(a)).addScaledVector(y, Math.sin(a)), t = x.clone().multiplyScalar(-Math.sin(a)).addScaledVector(y, Math.cos(a));
      const [from, to] = c.filter((v) => v.clone().sub(m).dot(o) > 0).sort((u, v) => u.dot(t) - v.dot(t)), [f, g] = [idOf(from), idOf(to)], key = `${Math.min(f, g)} ${Math.max(f, g)}`;
      if (!edges.has(key)) edges.set(key, edges.size);
      edge.push(edges.get(key)); way.push(f < g ? 1 : -1); phase.push(phaseOf(edges.get(key)));
    }
    out.push({ inverse: at.invert(), way, phase, edge });
  }
  return out;
}

const HEAD = `uniform vec3 uWay, uPhase; uniform float uRun, uFlash; varying vec3 vPlate; float vaultLamp = 0.0; vec3 vaultLight = vec3(0.0);
void vaultRun(float mark) {
  const float A = 0.525731, RHO = 0.303531;   // half an edge; the middle of a plate to its edge
  float near = 1.0, s = 0.0, phase = 0.0;
  for (int k = 0; k < 3; k++) {
    float a = (float(k) / 3.0 - 0.25) * 6.2831853; vec2 o = vec2(cos(a), sin(a)); float d = RHO - dot(vPlate.xy, o);
    if (d < near) { near = d; float w = k == 0 ? uWay.x : k == 1 ? uWay.y : uWay.z; phase = k == 0 ? uPhase.x : k == 1 ? uPhase.y : uPhase.z; s = 0.5 + 0.5 * w * dot(vPlate.xy, vec2(-o.y, o.x)) / A; }
  }
  vaultLamp = step(near, 0.0125) * mark;
  float q = uRun - s + phase + 9.0, n = floor(q), on = ${REST} + exp(-${TAIL.toFixed(1)} * (q - n));
  vec3 c = mod(n, ${EVERY}.0) < 0.5 ? vec3(1.0, 0.10, 0.62) : vec3(1.0, 0.52, 0.10);
  vaultLight = (c * on * 2.6 + vec3(pow(on, 6.0) * 0.5)) * (1.0 + 2.0 * uFlash);
}
`;

export function runVaultLights(model, time) {
  const frames = plateFrames(), flash = frames.map(() => ({ value: 0 })); let lamps = 0;
  model.updateWorldMatrix(true, true); const home = model.matrixWorld.clone().invert(), nodes = [];
  model.traverse((o) => { const f = /^Plate-(\d+)$/.exec(o.name); if (f) nodes.push([+f[1], o]); });
  for (const [f, o] of nodes) o.traverse((m) => {
    if (!m.isMesh || !m.material.emissive || (!m.material.emissiveMap && m.material.emissive.getHex() === 0)) return;
    const F = frames[f], uniforms = { uWay: { value: new THREE.Vector3(...F.way) }, uPhase: { value: new THREE.Vector3(...F.phase) }, uRun: time, uFlash: flash[f], uPlate: { value: F.inverse.clone().multiply(home).multiply(m.matrixWorld) } };
    m.material = m.material.clone(); lamps++;
    m.material.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uniforms);
      sh.vertexShader = `uniform mat4 uPlate; varying vec3 vPlate;\n${sh.vertexShader}`.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPlate = (uPlate * vec4(position, 1.0)).xyz;');
      sh.fragmentShader = `${HEAD}${sh.fragmentShader}`
        // where a lamp is painted in the seam: its own light goes, the running one comes
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          vaultRun(smoothstep(0.2, 0.45, max(totalEmissiveRadiance.r, totalEmissiveRadiance.b)));
          totalEmissiveRadiance = mix(totalEmissiveRadiance, vaultLight, vaultLamp); diffuseColor.rgb *= 1.0 - 0.92 * vaultLamp;`);
    };
    m.material.customProgramCacheKey = () => 'vault-lights'; m.material.needsUpdate = true;
  });
  return { flash, lamps, plates: nodes.length };
}
