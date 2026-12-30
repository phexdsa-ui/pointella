// The green test (docs/characters.md, "What swings"; Phex: "model rendered without any lightning or shadows in one bright color. run
// with the clothes through the test animations"): the body in flat bright green, what is worn in flat violet (its inside dark blue),
// loose hair in flat orange (Phex: "maybe hairs should have another distinguishable color").
// Green in the middle of the violet is the body coming through, or a hole in the cloth.
//   const G = createGreen(scene)
//     .show(body, worn)    from now on these are drawn so and nothing else is; again after something was put on or taken off
//     .off()               every material as it was
//     .on                  is it on
// tests/bleed.js counts the pixels.
import * as THREE from 'three';

export const GREEN = { body: 0x28ff5a, cloth: 0x965aeb, inside: 0x2d286e, hair: 0xff9a1f };
const HAIR = /^(ponytail|hair)$/; // worn.js names its meshes

const flat = (hex, inside = hex) => {
  const m = new THREE.MeshBasicMaterial({ color: hex, side: THREE.DoubleSide, toneMapped: false, fog: false });
  if (inside !== hex) { const c = new THREE.Color(inside); m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `if (!gl_FrontFacing) diffuseColor.rgb = vec3(${[c.r, c.g, c.b].map((x) => x.toFixed(4)).join(', ')});`); }; m.customProgramCacheKey = () => 'green-inside'; }
  return m;
};
const stopped = (o, own) => { const s = o.userData.stop; if (!s) return null; if (!own.has(s)) own.set(s, s.into(flat(GREEN.cloth, GREEN.inside))); return own.get(s); }; // cloth with a stop behind it (backstop.js) keeps it here

export function createGreen(scene) {
  const body = flat(GREEN.body), cloth = flat(GREEN.cloth, GREEN.inside), hair = flat(GREEN.hair), own = new Map(); let was = null;
  function off() { if (!was) return; for (const [o, m, layers] of was) { o.material = m; o.layers.mask = layers; } was = null; }
  return {
    get on() { return !!was; }, off,
    show(bodies, worn) {
      off(); was = []; const B = new Set(), W = new Set(); for (const o of bodies) o?.traverse((x) => B.add(x)); for (const o of worn) o?.traverse((x) => { W.add(x); B.delete(x); });
      scene.traverse((o) => { if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return; was.push([o, o.material, o.layers.mask]); if (o.isMesh && (B.has(o) || W.has(o))) o.material = W.has(o) ? stopped(o, own) ?? (HAIR.test(o.name) ? hair : cloth) : body; else o.layers.mask = 0; }); // the rest is not drawn: no lights matter to a flat colour
    },
    dispose() { off(); body.dispose(); cloth.dispose(); hair.dispose(); for (const m of own.values()) m.dispose(); },
  };
}
