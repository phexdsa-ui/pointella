// Ships, monsters and what stands along the way, for Gate Racer and our films: the light models of the battle map (src/ships/game/, docs/lms/model-ships.md)
// as three.js meshes. Nose to +x, up +y, right-hand side +z, half its length 1.
//   await loadPiece(id)               its geometry and picture, once (a beast bends as on the map)
//   pieceMesh(piece, { colour, beast, fade }) a mesh of it in a team colour (glowing parts); mesh.uniforms.uPhase: how far through its movement
//   lampDir                           where the light comes from, in the world
import * as THREE from 'three';
import { pack } from '../engine/squeeze.js';
import { readLight as readShip } from './light-mesh.js';
import { BEASTS, movedGLSL } from '../beasts/beasts.js';

const file = (n) => new URL(`./game/${n}`, import.meta.url).href, had = new Map();
export const lampDir = new THREE.Vector3(-0.45, 0.75, 0.5).normalize();

export function loadPiece(id) {
  if (!had.has(id)) had.set(id, (async () => {
    const picture = new Image(); picture.src = file(`${id}.webp`);
    const [r] = await Promise.all([fetch(file(`${id}.bin`)), picture.decode()]);
    if (!r.ok) throw new Error(`${r.status} ${id}`);
    const s = readShip(await r.arrayBuffer()), v = new DataView(s.mesh.buffer, s.mesh.byteOffset, s.mesh.byteLength), n = s.corners;
    const pos = new Int16Array(n * 4), uv = new Uint16Array(n * 2), nor = new Int8Array(n * 4);
    for (let i = 0; i < n; i++) { const o = i * 16; for (let k = 0; k < 4; k++) pos[i * 4 + k] = v.getInt16(o + k * 2, true); uv[i * 2] = v.getUint16(o + 8, true); uv[i * 2 + 1] = v.getUint16(o + 10, true); for (let k = 0; k < 3; k++) nor[i * 4 + k] = v.getInt8(o + 12 + k); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2, true)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 4, true));
    g.setIndex(new THREE.BufferAttribute(s.index.slice(s.lods[0].from, s.lods[0].from + s.lods[0].n), 1));
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.4);
    const map = new THREE.Texture(picture); map.flipY = false; map.anisotropy = 4; map.needsUpdate = true;
    return { id, geometry: g, map: await pack(map) };
  })().catch((e) => { had.delete(id); throw e; }));
  return had.get(id);
}

const VS = `uniform vec4 uBend; varying vec2 vUv; varying vec3 vN, vW; varying float vFar;
  ${movedGLSL}
  void main() { vec4 w = modelMatrix * vec4(moved(position.xyz, uBend), 1.0); vUv = uv; vN = mat3(modelMatrix) * normal.xyz; vW = w.xyz; vec4 mv = viewMatrix * w; vFar = -mv.z; gl_Position = projectionMatrix * mv; }`;
const FS = `uniform sampler2D uMap; uniform vec3 uTeam, uLamp, uHaze; uniform vec3 uGain; uniform float uFade; varying vec2 vUv; varying vec3 vN, vW; varying float vFar;
  void main() { vec3 c = texture2D(uMap, vUv).rgb, n = normalize(vN), e = normalize(cameraPosition - vW); if (dot(n, e) < 0.0) n = -n;
    float d = max(0.0, dot(n, uLamp)), lum = dot(c, vec3(0.3, 0.59, 0.11)), sp = pow(max(0.0, dot(n, normalize(uLamp + e))), 30.0) * 0.3, side = 1.0 - max(0.0, dot(n, e));
    float glow = smoothstep(0.42, 0.7, lum) * smoothstep(0.07, 0.19, c.b - c.r);
    vec3 r = mix(c * (0.36 + 0.95 * d) + sp + side * side * side * 0.45 * mix(uHaze * 1.6, uTeam, uGain.y), mix(uTeam * 1.25, c * 1.5, uGain.z), glow) * uGain.x;
    r = mix(uHaze, r, exp(-vFar * uFade)); gl_FragColor = vec4(r, 1.0); }`;
export function pieceMesh(piece, { colour = '#8fbaff', beast = null, haze = [0.02, 0.03, 0.07], fade = 0.0011, own = false } = {}) {
  const c = new THREE.Color().setStyle(colour, THREE.LinearSRGBColorSpace), B = beast && BEASTS[beast];
  const uniforms = { uMap: { value: piece.map }, uTeam: { value: new THREE.Vector3(c.r, c.g, c.b) }, uLamp: { value: lampDir }, uHaze: { value: new THREE.Vector3(...haze) }, uGain: { value: new THREE.Vector3(B || own ? 1.1 : 1.3, B || own ? 0 : 1, B || own ? 1 : 0) }, uFade: { value: fade }, uBend: { value: new THREE.Vector4(B?.bend ?? 0, 0, B?.by ?? 0, 0) } };
  const m = new THREE.Mesh(piece.geometry, new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide }));
  m.speed = B?.speed ?? 0; return m;
}
