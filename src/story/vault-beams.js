// The Vault's light beams, drawn live (Phex: "it needs more effects though. light beams enmasse"): fans of light out of every gap
// between its plates, eleven an edge, swaying along the gap, and three long searchlights out of each of its twelve corners. Asleep
// only a short faint glow stands in the gaps; as the plates open the beams shoot out, and round a plate that is hit they flare.
// One draw call: every beam is a ribbon turned to the camera, hidden behind the plates like anything else.
//
//   const B = createVaultBeams(time)   time: { value } in seconds (the running lights' own clock)
//   parent.add(B.mesh)                 parent: the space of the plates (radius 1), turning with them
//   B.open.value = 0 .. 1              how far they are out
//   B.flash[f] = 1                     the beams round plate f flare
import * as THREE from 'three';

export const BEAMS = Object.freeze({ edge: 11, corner: 3, reach: 1.7, search: 3.4 });   // beams a gap and a corner, their lengths in the Vault's radius (choices)
const GOLD = [1, 0.58, 0.16], ROSE = [1, 0.14, 0.62], CREAM = [1, 0.86, 0.62];
const noise = (i) => { const x = Math.sin(i * 127.1 + 3.7) * 43758.5453; return x - Math.floor(x); };   // the same beams every time

// every beam: its way out, the way it sways, where it starts, how long and wide, its colour, the two plates beside it
export function beamList() {
  const p = new THREE.IcosahedronGeometry(1, 0).attributes.position, key = (v) => v.toArray().map((x) => x.toFixed(3) * 1 + 0).join(), edges = new Map(), corners = new Map(), out = [];
  for (let i = 0, f = 0; i < p.count; i += 3, f++) {
    const c = [0, 1, 2].map((k) => new THREE.Vector3().fromBufferAttribute(p, i + k));
    for (let k = 0; k < 3; k++) {
      const [a, b] = [c[k], c[(k + 1) % 3]], id = [key(a), key(b)].sort().join('|');
      if (edges.has(id)) edges.get(id).plates.push(f); else edges.set(id, { a, b, plates: [f] });
      if (!corners.has(key(c[k]))) corners.set(key(c[k]), { a: c[k], plates: [] });
      corners.get(key(c[k])).plates.push(f);
    }
  }
  let n = 0;
  for (const { a, b, plates } of edges.values()) for (let k = 0; k < BEAMS.edge; k++, n++) {
    const at = a.clone().lerp(b, (k + 0.5 + (noise(n) - 0.5) * 0.7) / BEAMS.edge), long = noise(n + 500);
    out.push({ dir: at.clone().normalize(), sway: b.clone().sub(a).normalize().multiplyScalar(0.05 + 0.06 * noise(n + 900)), start: at.length() * 0.55, length: BEAMS.reach * (0.45 + 0.75 * long * long), width: 0.018 + 0.03 * noise(n + 300), colour: n % 3 === 0 ? ROSE : n % 3 === 1 ? GOLD : CREAM, plates, search: false });
  }
  for (const { a, plates } of corners.values()) for (let k = 0; k < BEAMS.corner; k++, n++) {
    const side = new THREE.Vector3(noise(n) - 0.5, noise(n + 40) - 0.5, noise(n + 80) - 0.5).cross(a).normalize();
    out.push({ dir: a.clone(), sway: side.multiplyScalar(0.28), start: 0.9, length: BEAMS.search * (0.7 + 0.5 * noise(n + 7)), width: 0.03, colour: k === 1 ? ROSE : k ? CREAM : GOLD, plates: [plates[k % plates.length], plates[(k + 2) % plates.length]], search: true });
  }
  return out;
}

export function createVaultBeams(time) {
  const list = beamList(), geo = new THREE.InstancedBufferGeometry(), open = { value: 0 }, flash = new Float32Array(20);
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3]); geo.instanceCount = list.length;
  const put = (name, n, f) => geo.setAttribute(name, new THREE.InstancedBufferAttribute(new Float32Array(list.flatMap(f)), n));
  put('aDir', 3, (b) => b.dir.toArray()); put('aSway', 3, (b) => b.sway.toArray()); put('aForm', 4, (b, i) => [b.start, b.length, b.width, noise(i + 70)]);
  put('aColour', 3, (b) => b.colour); put('aPlates', 3, (b) => [...b.plates, b.search ? 1 : 0]);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1); geo.boundingBox = new THREE.Box3(new THREE.Vector3(-1, -1, -1), new THREE.Vector3(1, 1, 1));   // for a page that frames the Vault by its size
  const mat = new THREE.ShaderMaterial({
    uniforms: { uRun: time, uOpen: open, uFlash: { value: flash } },
    vertexShader: `uniform float uRun, uOpen, uFlash[20]; attribute vec3 aDir, aSway, aColour, aPlates; attribute vec4 aForm; varying vec2 vAt; varying vec3 vCol; varying float vPhase;
      void main() {
        float hit = max(uFlash[int(aPlates.x + 0.5)], uFlash[int(aPlates.y + 0.5)]), search = aPlates.z, p = aForm.w * 6.2831853;
        float beat = 0.62 + 0.38 * sin(uRun * (1.1 + aForm.w * 1.7) + p * 3.0);
        vec3 dir = normalize(aDir + aSway * sin(uRun * mix(0.8, 0.45, search) + p));
        float grow = mix(0.45 * (1.0 - search), 1.0, uOpen) * (0.8 + 0.2 * beat) * (1.0 + 0.6 * hit);
        vec3 a = (modelViewMatrix * vec4(dir * aForm.x, 1.0)).xyz, b = (modelViewMatrix * vec4(dir * (aForm.x + aForm.y * grow), 1.0)).xyz;
        vec3 at = mix(a, b, position.y), axis = normalize(b - a), side = cross(axis, normalize(-at)); float turn = length(side);
        float wide = aForm.z * length(modelViewMatrix[0].xyz) * mix(0.6, 2.6, position.y) * (1.0 + 0.8 * hit);
        gl_Position = projectionMatrix * vec4(at + side / max(turn, 0.001) * position.x * wide, 1.0);
        vAt = position.xy; vPhase = p;
        vCol = aColour * beat * mix(0.45, 1.0, uOpen) * smoothstep(0.08, 0.45, turn) * mix(1.15, 0.95, search) * (1.0 + 2.2 * hit);   // one that points at the eye would cover everything: it fades
      }`,
    fragmentShader: `uniform float uRun; varying vec2 vAt; varying vec3 vCol; varying float vPhase;
      void main() {
        float across = exp(-vAt.x * vAt.x * 5.0) * (1.0 - vAt.x * vAt.x), along = pow(1.0 - vAt.y, 1.35), pulse = 0.8 + 0.5 * pow(0.5 + 0.5 * sin(vAt.y * 14.0 - uRun * 5.0 + vPhase), 6.0);
        vec3 c = vCol * across * along * pulse + vCol.ggg * exp(-vAt.x * vAt.x * 40.0) * along * along * 0.35;
        gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0));   // a canvas the page shines through stays clear where a beam ends
      }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, premultipliedAlpha: true, side: THREE.DoubleSide, toneMapped: false,
  });
  const mesh = new THREE.Mesh(geo, mat); Object.assign(mesh, { name: 'Vault-beams', frustumCulled: false, renderOrder: 2 });
  return { mesh, open, flash, count: list.length, dispose() { geo.dispose(); mat.dispose(); } };
}
