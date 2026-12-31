// Models built by script in Blender (tools/blender/palace.py, room.py), each part drawn once for all its places (docs/concert-film.md).
//   await placed('room', { light }, { Low: [Matrix4, ...], ... }, (material) => ...)     a group; the light file for a phone; every material is handed over once
//   await statue('muse', { light })     the shape of one, a unit high on y 0, to be drawn in any stuff
//   place(x, y, z, turn, along)      such a place
import * as THREE from 'three';
import { loadGlb } from '../../chars/sample.js';

export const place = (x, y, z, turn = 0, along = 1) => new THREE.Matrix4().makeRotationY(turn).scale(new THREE.Vector3(1, 1, along)).setPosition(x, y, z);
export async function placed(name, { light = false } = {}, places, dress) {
  const g = await loadGlb(new URL(light ? `./models/${name}-low.glb` : `./models/${name}.glb`, import.meta.url).href), out = new THREE.Group(), had = new Map(), M = new THREE.Matrix4();
  g.updateMatrixWorld(true); const look = (m) => { if (!had.has(m.name)) { for (const k of ['map', 'normalMap', 'emissiveMap']) if (m[k]) m[k].anisotropy = 8; had.set(m.name, dress(m) ?? m); } return had.get(m.name); };
  g.traverse((o) => { if (!o.isMesh) return; const at = places[o.name.split('_')[0]] ?? places[o.parent.name.split('_')[0]]; if (!at) return; const I = new THREE.InstancedMesh(o.geometry, look(o.material), at.length); at.forEach((p, i) => I.setMatrixAt(i, M.multiplyMatrices(p, o.matrixWorld))); I.name = o.name.split('_')[0] in places ? o.name.split('_')[0] : o.parent.name.split('_')[0]; I.frustumCulled = false; I.receiveShadow = true; out.add(I); });
  return out;
}

export async function statue(name, { light = false } = {}) {
  const g = await loadGlb(new URL(light ? `./models/${name}-low.glb` : `./models/${name}.glb`, import.meta.url).href), v = new THREE.Vector3(); g.updateMatrixWorld(true); let of = null; g.traverse((o) => { if (o.isMesh) of ??= o; });
  const src = of.geometry, n = src.attributes.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), m = new THREE.Matrix3().getNormalMatrix(of.matrixWorld);
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(src.attributes.position, i).applyMatrix4(of.matrixWorld).toArray(P, i * 3); v.fromBufferAttribute(src.attributes.normal, i).applyMatrix3(m).normalize().toArray(N, i * 3); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.BufferAttribute(N, 3)); out.setIndex(src.index); return out;
}
