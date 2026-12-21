// A ship ready to draw with three.js (docs/ships.md): its textured model as it
// is, LEN long, nose to +z, centred, with Pointella's glowing dot highlights
// along the clean mesh's sharp edges on top. Used by the ships page
// (games/ships.html) and the story scene (games/scene.html).
//   dotsMaterial()            the highlights' material: soft round glowing dots,
//                             added up, a slow light running along them
//                             (uniforms uTime, uSize, uScale = drawing height in px)
//   loadShip(id, material, { step, len })
//     returns { root, model, dots, textured, lines, size }
import * as THREE from 'three';
import { loadGlb, edgeLines } from '../chars/sample.js';
import { SHIPS, shipFiles } from './ships.js';

export function dotsMaterial(size = 3.4) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uSize: { value: size }, uScale: { value: 400 } },
    vertexShader: `uniform float uTime, uSize, uScale; attribute vec3 aCol; varying vec3 vCol;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv;
        float run = 0.75 + 0.25 * sin(uTime * 2.0 - (position.x + position.z) * 0.8);
        vCol = aCol * run; gl_PointSize = max(2.0, uSize * uScale * 0.05 / -mv.z); }`,
    fragmentShader: `varying vec3 vCol; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; vec3 c = vCol * exp(-d * 3.0); gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0)); }`, // alpha by brightness: faint dots must not darken what is behind the canvas
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}

export async function loadShip(id, material, { step = async () => {}, len = 10 } = {}) {
  const S = SHIPS[id], f = shipFiles(id);
  await step(0.1, `Downloading the ${S.title}…`);
  const [model, lines] = await Promise.all([loadGlb(f.model), loadGlb(f.lines)]);
  await step(0.6, 'Drawing the highlights…');
  const group = new THREE.Group(); group.add(model); model.rotation.y = -Math.PI / 2; // Tripo's front (the nose) to +z
  const b0 = new THREE.Box3().setFromObject(group), s = len / Math.max(...b0.getSize(new THREE.Vector3()).toArray());
  group.scale.setScalar(s); group.position.copy(b0.getCenter(new THREE.Vector3()).multiplyScalar(-s)); group.updateMatrixWorld(true);
  const lg = new THREE.Group(); lg.add(lines); lines.rotation.y = -Math.PI / 2; lg.updateMatrixWorld(true);
  { const a = new THREE.Box3().setFromObject(lg), b = new THREE.Box3().setFromObject(group), k = b.getSize(new THREE.Vector3()).y / a.getSize(new THREE.Vector3()).y;
    lg.scale.setScalar(k); lg.position.copy(b.getCenter(new THREE.Vector3()).sub(a.getCenter(new THREE.Vector3()).multiplyScalar(k))); lg.updateMatrixWorld(true); }
  const E = edgeLines(lg, { angle: S.angle, minLen: S.minLen, smooth: 4, spacing: 0.035, line: () => [0.55, 0.85, 1.4] });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(E.pos, 3)); geo.setAttribute('aCol', new THREE.Float32BufferAttribute(E.col, 3));
  const dots = new THREE.Points(geo, material);
  const root = new THREE.Group(); root.add(group, dots);
  let textured = false; model.traverse((o) => { if (o.isMesh && o.material?.map) textured = true; });
  return { root, model: group, dots, textured, lines: E.pos.length / 3, size: new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3()) };
}
