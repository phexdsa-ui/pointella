// A photo studio for polished metal to mirror (docs/ships.md, "What metal mirrors"): long soft strips of light on a dark
// ground. Metal has no look of its own, it shows what is round it: in a plain grey room bronze looks like brown wood.
//   studio()   a scene for three's PMREMGenerator.fromScene, for mirror() in load-ship.js
import * as THREE from 'three';

// [x, y, z, width, height, brightness, colour]: warm above and to the left, cool behind, a weak warm floor
const STRIPS = [
  [0, 9, 0, 14, 3, 9, 0xfff1dc], [-9, 4, 5, 3, 9, 6, 0xffe2bd], [9, 3, 4, 1.5, 9, 7, 0xffffff], [0, 2, 10, 8, 1, 4, 0xffffff],
  [8, 2, -7, 5, 4, 3, 0x8fb4ff], [-7, 1, -8, 6, 3, 3, 0x8fb4ff], [0, -8, 3, 10, 2, 1.2, 0xffc890],
];

export function studio() {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0.035, 0.045, 0.075);
  for (const [x, y, z, w, h, k, col] of STRIPS) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide }));
    strip.position.set(x, y, z); strip.lookAt(0, 0, 0); scene.add(strip);
  }
  return scene;
}
