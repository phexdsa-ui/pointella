// Bright things shine (docs/engine.md, "Glow and a mirror floor"): the frame is drawn into a texture, what is brighter than
// `from` spreads softly, and both together go on the screen with film-like highlights.
//
//   const glow = createGlow(stage, { strength: 0.32, spread: 0.5, from: 0.55, light: 1.15 })
//     glow.draw(scene, cam)   instead of stage.draw(): give the scene a background, the canvas is not see-through then
//     await glow.warm(objects)  their shaders made ready beforehand, as this draws them: a first look at something new holds nothing up
//     glow.dispose()
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

// What shines, picked calmly. The pass this replaces reads one spot in every 4 x 4 pixels and takes its light whole or not at
// all, so a line thinner than that flashes while the eye moves. Here all 16 count, one very bright pixel only a little
// (each spot weighs less the brighter it is), and light comes in softly from `from` on.
const PICK = `uniform sampler2D tDiffuse; uniform float luminosityThreshold; uniform vec2 uPixel; varying vec2 vUv;
  void main() {
    vec3 sum = vec3(0.0); float all = 0.0;
    for (int i = 0; i < 4; i++) {
      vec3 c = clamp(texture2D(tDiffuse, vUv + uPixel * (vec2(float(i % 2), float(i / 2)) * 2.0 - 1.0)).rgb, 0.0, 8.0);
      float k = 1.0 / (1.0 + luminance(c)); sum += c * k; all += k;
    }
    vec3 c = sum / all; float v = luminance(c), knee = luminosityThreshold * 0.6, soft = clamp(v - luminosityThreshold + knee, 0.0, 2.0 * knee);
    gl_FragColor = vec4(c * max(soft * soft / (4.0 * knee + 1e-4), v - luminosityThreshold) / max(v, 1e-4), 1.0);
  }`;

export function createGlow(stage, { strength = 0.32, spread = 0.5, from = 0.55, light = 1.15 } = {}) {
  const { three } = stage, size = new THREE.Vector2(), target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }), composer = new EffectComposer(three, target), picture = new RenderPass(stage.scene, stage.cam), bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), strength, spread, from), out = new OutputPass();
  const pixel = bloom.highPassUniforms.uPixel = { value: new THREE.Vector2(1, 1) }; bloom.materialHighPassFilter.fragmentShader = PICK;
  composer.setPixelRatio(1); composer.addPass(picture); composer.addPass(bloom); composer.addPass(out); let w = 0, h = 0;
  return {
    composer, bloom,
    draw(scene = stage.scene, cam = stage.cam) {
      if (stage.lost) return; three.getDrawingBufferSize(size); if (size.x !== w || size.y !== h) { w = size.x; h = size.y; composer.setSize(w, h); bloom.setSize(w / 2, h / 2); pixel.value.set(1 / w, 1 / h); }
      picture.scene = scene; picture.camera = cam; const was = three.toneMapping, by = three.toneMappingExposure; three.toneMapping = THREE.ACESFilmicToneMapping; three.toneMappingExposure = light; composer.render(); three.toneMapping = was; three.toneMappingExposure = by;
    },
    async warm(objects, scene = stage.scene, cam = stage.cam) {
      if (stage.lost) return; const was = three.getRenderTarget(), all = []; three.setRenderTarget(target); try { for (const o of objects) all.push(three.compileAsync(o, cam, scene)); } finally { three.setRenderTarget(was); } // the shaders of what goes into a texture are others than those for the screen
      await Promise.race([Promise.all(all), new Promise((ok) => setTimeout(ok, 5000))]); // a view that is lost meanwhile would never say it is ready
    },
    dispose() { for (const p of [picture, bloom, out]) p.dispose(); composer.dispose(); target.dispose(); },
  };
}
