// Bright things shine (docs/engine.md, "Glow and a mirror floor"): the frame is drawn into a texture, what is brighter than
// `from` spreads softly, and both together go on the screen with film-like highlights.
//
//   const glow = createGlow(stage, { strength: 0.32, spread: 0.5, from: 0.55, light: 1.15 })
//     glow.draw(scene, cam)   instead of stage.draw(): give the scene a background, the canvas is not see-through then
//     glow.dispose()
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export function createGlow(stage, { strength = 0.32, spread = 0.5, from = 0.55, light = 1.15 } = {}) {
  const { three } = stage, size = new THREE.Vector2(), target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 }), composer = new EffectComposer(three, target), picture = new RenderPass(stage.scene, stage.cam), bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), strength, spread, from), out = new OutputPass();
  composer.setPixelRatio(1); composer.addPass(picture); composer.addPass(bloom); composer.addPass(out); let w = 0, h = 0;
  return {
    composer, bloom,
    draw(scene = stage.scene, cam = stage.cam) {
      if (stage.lost) return; three.getDrawingBufferSize(size); if (size.x !== w || size.y !== h) { w = size.x; h = size.y; composer.setSize(w, h); bloom.setSize(w / 2, h / 2); }
      picture.scene = scene; picture.camera = cam; const was = three.toneMapping, by = three.toneMappingExposure; three.toneMapping = THREE.ACESFilmicToneMapping; three.toneMappingExposure = light; composer.render(); three.toneMapping = was; three.toneMappingExposure = by;
    },
    dispose() { for (const p of [picture, bloom, out]) p.dispose(); composer.dispose(); target.dispose(); },
  };
}
