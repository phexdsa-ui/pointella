// The light a whole character stands in where it is looked at closely (docs/characters.md, "The studio"): soft lamps that leather
// and metal mirror, and one warm lamp that throws shadows, so an arm darkens the coat behind it.
//   const studio = createStudio(stage)      a view of src/engine/stage.js; takes the place of light(scene, 'people')
//     .dress(c)       a character of buildTextured, at rest: its skeleton's own plain mesh throws the shadow (20 000 to 120 000
//                     triangles instead of 340 000), the textured one receives it
//     .follow(c)      every frame, before the draw: the lamp's picture of the shadow stays round the character
//     .again()        in the stage's onBack: the mirrored lamps are drawn anew
//     .shadows = false   without (a slow phone)
import * as THREE from 'three';
import { createSurroundings } from '../engine/surroundings.js';

const SUN = [-3, 6, 8], REACH = 7.5; // where the warm lamp stands; world units the shadow's picture reaches: a character is about 10 tall
const ROUGH = 0.52; // what a model without its own map shines like: leather and skin, not chalk

// the lamps as a small room: a dark blue night, a large soft warm lamp in front, a cool strip behind each shoulder, a low floor light
function lamps() {
  const s = new THREE.Scene(), glow = (hex, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), side: THREE.DoubleSide });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(30, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 vAt; void main() { vAt = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec3 vAt; void main() { gl_FragColor = vec4(mix(vec3(.015, .013, .02), vec3(.10, .14, .24), smoothstep(-.6, .9, normalize(vAt).y)), 1.0); }' })));
  for (const [w, h, x, y, z, hex, k] of [[12, 12, -11, 12, 13, 0xffeedd, 4], [5, 16, 17, 3, -9, 0x7fa2ff, 7], [4, 16, -17, 2, -10, 0x9fb8ff, 5], [9, 5, 9, 1, 15, 0xdfe8ff, .6]]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glow(hex, k)); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  }
  s.dispose = () => s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return s;
}

export function createStudio(stage, { map = 1024 } = {}) {
  const { three, scene } = stage, around = createSurroundings(stage), at = new THREE.Vector3();
  three.shadowMap.enabled = true; three.shadowMap.type = THREE.PCFSoftShadowMap;
  scene.environment = around.get('studio', lamps, 0.03); scene.environmentIntensity = 0.5;
  const sun = new THREE.DirectionalLight(0xfff0dc, 3.4), rim = new THREE.DirectionalLight(0x7fa2ff, 2), sky = new THREE.HemisphereLight(0xdfe8ff, 0x2a1c26, 0.3);
  rim.position.set(6, 3, -8); sun.castShadow = true; sun.shadow.mapSize.set(map, map); sun.shadow.radius = 3; sun.shadow.bias = -0.002; sun.shadow.normalBias = 0.09;
  Object.assign(sun.shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 1, far: 40 });
  scene.add(sun, sun.target, rim, sky);
  return {
    sun,
    dress(c) {
      if (!c.model) return;
      const caster = c.mesh; caster.visible = true; caster.castShadow = true; caster.frustumCulled = false; // seen by the lamp alone
      caster.material = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false, side: THREE.DoubleSide }); caster.material.shadowSide = THREE.BackSide;
      for (const m of new Set([c.model.material, ...c.model.parent.children.map((o) => o.material)])) if (m?.isMeshStandardMaterial && !m.roughnessMap && m.roughness > ROUGH) m.roughness = ROUGH; // a model without a map of its own is dull all over
      c.model.receiveShadow = true; c.model.parent.traverse((o) => { if (o.isMesh && o !== caster) o.receiveShadow = true; });
      if (c.face?.uniforms) c.face.uniforms.uClear.value = 1; // soft light on the face: the mesh that throws the shadow is coarser and its mouth stays shut, so on lips and cheek it fell in patches
    },
    follow(c) { c.mesh.skeleton.bones.find((b) => b.name === 'Hip')?.getWorldPosition(at); sun.target.position.copy(at); sun.position.copy(at).add({ x: SUN[0] * 1.8, y: SUN[1] * 1.8, z: SUN[2] * 1.8 }); },
    again() { around.again(); },
    get shadows() { return sun.castShadow; }, set shadows(on) { sun.castShadow = on; },
  };
}
