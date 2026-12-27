// What polished things mirror (docs/engine.md, "Lost graphics memory"): a little scene drawn once into a texture, made when it is
// first asked for. The phone throws that texture away with the graphics memory, and three.js cannot draw it again by itself.
//
//   const around = createSurroundings(stage)
//   around.get('room', () => new RoomEnvironment(), 0.02)   the texture, for a material's envMap or scene.environment; 0.02: how blurred
//   around.again([root, ...])   in the stage's onBack: every one is drawn anew and put wherever the old one was: in the stage's
//                               scene and in these roots (models kept for later, not in the scene now)
import * as THREE from 'three';

export function createSurroundings(stage) {
  const made = new Map(); // name -> { build, blur, target }
  const paint = (m) => { const pm = new THREE.PMREMGenerator(stage.three), scene = m.build(); m.target = pm.fromScene(scene, m.blur); pm.dispose(); scene.dispose?.(); return m; };
  return {
    get(name, build, blur = 0.02) {
      if (!made.has(name)) made.set(name, paint({ build, blur }));
      return made.get(name).target.texture;
    },
    again(roots = []) {
      const now = new Map();
      for (const m of made.values()) { const old = m.target; paint(m); now.set(old.texture, m.target.texture); old.dispose(); }
      if (!now.size) return;
      const { scene } = stage;
      if (now.has(scene.environment)) scene.environment = now.get(scene.environment);
      for (const root of [scene, ...roots]) root.traverse((o) => { for (const m of [o.material].flat()) if (m?.envMap && now.has(m.envMap)) m.envMap = now.get(m.envMap); });
    },
  };
}
