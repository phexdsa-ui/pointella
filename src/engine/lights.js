// The light our models are looked at in (docs/engine.md, "Light"), so a thing looks the same on every page that shows it.
//   light(scene, 'things')   ships, buildings, monsters: cool sky, warm sun from the front left, blue from behind
//   light(scene, 'people')   a whole character: warm from the front left, blue from behind
//   light(scene, 'faces')    a face close up (Face tool, Lip tool, talking frame): soft, from the front
import * as THREE from 'three';

export const LIGHTS = {
  things: { sky: [0xbfd4ff, 0x1a1020, 1.1], suns: [[0xfff2e0, 2.2, [-4, 6, 8]], [0x6f9bff, 1.6, [6, 2, -8]]] },
  people: { sky: [0xdfe8ff, 0x2a1c26, 1.3], suns: [[0xfff2e0, 2.4, [-3, 6, 8]], [0x7fa2ff, 1.5, [6, 3, -8]]] },
  faces: { sky: [0xdfe8ff, 0x302030, 1.4], suns: [[0xfff2e0, 2.2, [-2, 5, 8.5]]] },
};

export function light(scene, name) {
  const { sky, suns } = LIGHTS[name];
  scene.add(new THREE.HemisphereLight(...sky));
  for (const [colour, strong, at] of suns) { const sun = new THREE.DirectionalLight(colour, strong); sun.position.set(...at); scene.add(sun); }
  return scene;
}
