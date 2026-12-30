// Dots on the ground that go by under someone who walks on the spot, so one sees where they go (docs/characters.md, "Moves made from words").
//   const g = createGround(scene)
//     .step(gone, leg, y)    each frame: gone: how far they would be (pose.gone, leg lengths), leg: one of those in the scene, y: the floor. gone null: no dots
//     .dots                  the points; .dispose()
import * as THREE from 'three';
import { BRAND } from '../../ui/brand.js';

const N = 48, GAP = 1.6; // dots a side, how far apart (a character is 10 tall)
export function createGround(scene) {
  const at = new Float32Array(N * N * 3), col = new Float32Array(N * N * 4), c = new THREE.Color(BRAND.color.dot), half = (N - 1) / 2;
  for (let i = 0; i < N * N; i++) { const x = (i % N) - half, z = Math.floor(i / N) - half; at.set([x * GAP, 0, z * GAP], i * 3); col.set([c.r, c.g, c.b, Math.max(0, 1 - Math.hypot(x, z) / half) ** 1.5 * 0.7], i * 4); } // they fade out round about
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 4));
  const dots = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.16, vertexColors: true, transparent: true, depthWrite: false })); dots.name = 'ground'; dots.frustumCulled = false; dots.visible = false; scene.add(dots);
  return {
    dots,
    step(gone, leg, y) { dots.visible = !!gone; if (gone) dots.position.set(-((gone[0] * leg) % GAP), y, -((gone[1] * leg) % GAP)); },
    dispose() { dots.removeFromParent(); g.dispose(); dots.material.dispose(); },
  };
}
