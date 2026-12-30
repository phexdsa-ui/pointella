// A fighter's picture for the select screen and VS (docs/brawl.md, "The select screen"), drawn from the model as it is dressed now:
//   takePicture({ three, scene, cam, body, pose, width, height })  -> a webp data URL; pose: [move, how far into it 0..1] (ending.js POSES)
// It leaves the camera, the canvas' size and the body in another state: the page puts its size back, a round resets the body.
// tools/brawl-art.mjs makes the ones without an outfit with it (games/brawl/art/); the page makes the dressed ones.
import { clip } from '../../src/chars/moves/play.js';
import { openHand } from './ending.js';

const lit = (o) => o.isLight || o.children.some(lit);
/** hides all but this one and the lights; the answer puts everything back */
export function alone(scene, ...keep) {
  const was = scene.children.map((o) => [o, o.visible]);
  for (const [o] of was) o.visible = keep.includes(o) || lit(o);
  return () => { for (const [o, v] of was) o.visible = v; };
}
export function takePicture({ three, scene, cam, body: B, pose: [name, part], width = 600, height = 660, quality = 0.86 }) {
  const A = B.c.actor, P = B.c.place, back = alone(scene, P), fov = cam.fov, turn = 0.75, lamps = [];
  scene.traverse((o) => { if (o.isLight) { lamps.push([o, o.intensity]); o.intensity *= 1.35; } }); // on their own they may be brighter than in the ring
  three.setPixelRatio(1); three.setSize(width, height, false); cam.clearViewOffset(); cam.fov = 16; cam.aspect = width / height; cam.updateProjectionMatrix(); cam.position.set(0.5, 6.4, 43); cam.lookAt(0.5, 6.1, 0);
  B.motion.go(name, { from: part * clip(name).secs, stiff: 400, speed: 0 }); let pose; for (let i = 0; i < 30; i++) pose = B.motion.step(1 / 60);
  Object.assign(B.pos, { x: 0, y: 0, z: 0, face: turn }); P.rotation.y = turn; P.scale.setScalar(B.size); P.position.set(0, 0, 0); P.updateMatrixWorld(true);
  A.apply(pose, { fist: openHand(name) ? 0.3 : 1 });
  P.position.set(-B.spot('Hip')[0], 0.5 - A.floor * B.size - Math.min(0.6, B.spot('L_Foot')[1], B.spot('R_Foot')[1]), 0); P.updateMatrixWorld(true);
  const O = B.c.outfit, px = height / 2 / Math.tan(cam.fov * Math.PI / 360); B.c.highlights.material.uniforms.uScale.value = px;
  if (O) { if (O.grips) A.grip('R'); O.scale(px); O.tick(0); } B.c.worn?.rest(); if (B.c.worn || B.c.highlights.visible) B.c.update({ dt: 0 }); B.c.worn?.rest(); // the cloth hangs anew, for the picture and after it
  three.render(scene, cam); const url = three.domElement.toDataURL('image/webp', quality);
  for (const [o, k] of lamps) o.intensity = k; back(); cam.fov = fov; cam.updateProjectionMatrix(); B.reset();
  return url;
}
