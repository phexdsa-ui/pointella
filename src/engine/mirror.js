// A floor that mirrors what stands on it (docs/engine.md, "Glow and a mirror floor"): the scene drawn once more from under the
// floor, at half the size, into a texture the floor's own shader reads.
//
//   const mirror = createMirror(stage, { height: 0, part: 0.5 })     height: of the floor; part: of the picture's size; lean: as in film.js
//     mirror.uniforms    { uMirror, uMirrorM }: give both to the floor's material; its place on the texture is
//                        (uMirrorM * world place).xy / .w
//     mirror.draw(scene, cam)    before the frame itself; mirror.off()   nothing to see in it, and nothing drawn
//     mirror.dispose()
import * as THREE from 'three';
import { leanLight } from './film.js';

export function createMirror(stage, { height = 0, part = 0.5, lean = false } = {}) {
  const { three } = stage, black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); black.needsUpdate = true;
  const target = new THREE.WebGLRenderTarget(1, 1, { ...(lean ? leanLight(three) : { type: THREE.HalfFloatType }), samples: 2 }), eye = new THREE.PerspectiveCamera(), uniforms = { uMirror: { value: black }, uMirrorM: { value: new THREE.Matrix4() } };
  const at = new THREE.Vector3(), way = new THREE.Vector3(), up = new THREE.Vector3(), plane = new THREE.Plane(), cut = new THREE.Vector4(), q = new THREE.Vector4(), size = new THREE.Vector2(), HALF = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  return {
    uniforms, target,
    off() { uniforms.uMirror.value = black; },
    draw(scene, cam) {
      if (stage.lost) return;
      cam.updateMatrixWorld(); three.getDrawingBufferSize(size).multiplyScalar(part).floor(); if (target.width !== size.x || target.height !== size.y) target.setSize(Math.max(1, size.x), Math.max(1, size.y));
      at.setFromMatrixPosition(cam.matrixWorld); if (at.y <= height) { uniforms.uMirror.value = black; return; } // from under the floor there is nothing in it
      cam.getWorldDirection(way); up.set(0, 1, 0).applyQuaternion(cam.quaternion); // the eye, turned over at the floor
      eye.position.set(at.x, 2 * height - at.y, at.z); eye.up.set(up.x, -up.y, up.z); eye.lookAt(at.x + way.x, 2 * height - (at.y + way.y), at.z + way.z); eye.updateMatrixWorld(); eye.projectionMatrix.copy(cam.projectionMatrix);
      // its near plane lies in the floor, so nothing below shows
      plane.set(up.set(0, 1, 0), -height - 0.02).applyMatrix4(eye.matrixWorldInverse); cut.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); const P = eye.projectionMatrix.elements;
      q.set((Math.sign(cut.x) + P[8]) / P[0], (Math.sign(cut.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); cut.multiplyScalar(2 / cut.dot(q)); P[2] = cut.x; P[6] = cut.y; P[10] = cut.z + 1; P[14] = cut.w; eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
      uniforms.uMirrorM.value.copy(HALF).multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse);
      uniforms.uMirror.value = black; const was = three.getRenderTarget(); three.setRenderTarget(target); three.clear(); three.render(scene, eye); three.setRenderTarget(was); uniforms.uMirror.value = target.texture;
    },
    dispose() { target.dispose(); black.dispose(); },
  };
}
