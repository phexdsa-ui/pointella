// What the gold and the lacquer of the concert mirror (docs/concert-film.md): a golden hall in a few boxes, its chandeliers, the night in its windows. Drawn once into a picture (engine/surroundings.js).
import * as THREE from 'three';
export function goldenRoom() {
  const s = new THREE.Scene(), box = (c, k, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
  s.background = new THREE.Color(0.10, 0.05, 0.02); box([0.34, 0.16, 0.06], 1, 0, -6, 0, 60, 0.2, 90); // the floor
  for (const x of [-22, 22]) { box([0.5, 0.33, 0.17], 1, x, 2, 0, 0.4, 16, 90); box([1, 0.66, 0.3], 0.9, x * 0.96, 3, 0, 0.4, 2, 90); for (let z = -40; z <= 40; z += 8) { box([0.12, 0.2, 0.5], 1.2, x * 0.97, 15, z, 0.4, 7, 4); box([1, 0.8, 0.5], 1.6, x * 0.95, 10, z + 4, 0.4, 14, 0.8); } }
  for (const z of [-46, 46]) box([0.7, 0.45, 0.2], 0.8, 0, 6, z, 46, 30, 0.4); for (let z = -40; z <= 40; z += 10) box([0.9, 0.55, 0.22], 1, 0, 21, z, 46, 0.4, 3);
  for (const x of [-9, 9]) for (let z = -36; z <= 36; z += 12) { box([1, 0.86, 0.62], 34, x, 15, z, 2.6, 1.2, 2.6); } box([1, 0.9, 0.75], 5, -8, 17, 30, 8, 0.3, 6);
  s.dispose = () => s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); return s;
}
