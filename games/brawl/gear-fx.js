// What the fighters' gear does in a move (docs/brawl.md, "Gear"): looks only. The jetpack burns while its wearer rises,
// the light blade leaves its light in the air on a blow with that hand.
//   const fx = createGearFx(scene)
//     .update(outfits, who, dt)   after the bodies are posed: outfits (wear.js, or null) and the two fighters of the rules
//     .scale(k)                   the dots' size on screen, as the highlights' uScale
//     .reset()   .alive           nothing in the air; how many dots are
import * as THREE from 'three';
import { highlightMaterial } from '../../src/chars/cast/build-textured.js';
import { LOOKS } from './body.js';

const N = 600, FLAME = [1.6, 0.75, 0.25], LIFE = { flame: 0.34, blade: 0.2 };
export function createGearFx(scene) {
  const geo = new THREE.BufferGeometry(), pos = new Float32Array(N * 3), col = new Float32Array(N * 3), v = new THREE.Vector3();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aCol', new THREE.BufferAttribute(col, 3));
  const mat = highlightMaterial(); mat.uniforms.uSize.value = 0.2; const dots = new THREE.Points(geo, mat); dots.frustumCulled = false; dots.visible = false; scene.add(dots);
  const live = Array.from({ length: N }, () => ({ left: 0, life: 1, v: [0, 0, 0], c: [0, 0, 0] })), last = [null, null]; let next = 0, owed = 0;
  const put = (x, y, z, c, life, vx = 0, vy = 0, vz = 0) => { const i = next, d = live[i]; next = (next + 1) % N; pos.set([x, y, z], i * 3); d.left = d.life = life; d.v = [vx, vy, vz]; d.c = c; };
  const spread = (k) => (Math.random() - 0.5) * k; // looks only: nothing in the rules depends on it
  const X = {
    get alive() { return live.filter((d) => d.left > 0).length; },
    scale(k) { mat.uniforms.uScale.value = k; },
    reset() { for (const d of live) d.left = 0; last.fill(null); dots.visible = false; },
    update(outfits, who, dt) {
      if (dt > 0) {
        let on = false; owed = Math.min(owed + dt * 260, 16); const n = Math.floor(owed); owed -= n;
        for (let i = 0; i < N; i++) { const d = live[i]; if (d.left <= 0) { col.fill(0, i * 3, i * 3 + 3); continue; } d.left -= dt; const k = Math.max(0, d.left / d.life); for (let a = 0; a < 3; a++) { pos[i * 3 + a] += d.v[a] * dt; col[i * 3 + a] = d.c[a] * k; } on = true; }
        who.forEach((f, i) => {
          const o = outfits[i], jet = o?.worn.jet, blade = o?.worn.blade;
          if (jet && f.y > 0 && f.vy > 0 && /jump|strike/.test(f.act)) for (let k = 0; k < n; k++) for (const s of [-0.26, 0.26]) {
            v.set(s, -0.42, 0); jet.localToWorld(v); put(v.x + spread(0.3), v.y + spread(0.2), v.z + spread(0.3), FLAME, LIFE.flame * (0.6 + Math.random() * 0.4), spread(2.4), -8 - Math.random() * 4, spread(2.4)); on = true;
          }
          if (blade && f.act === 'strike' && LOOKS[f.move]?.limb === 'R_Hand') {
            const L = blade.userData.length, now = [0.35, 0.55, 0.78, 1].map((u) => blade.localToWorld(new THREE.Vector3(0, L * u, 0))), g = o.glowOf().map((c) => c * 1.5 + 0.15);
            if (last[i]) now.forEach((p, k) => { const q = last[i][k], steps = Math.min(8, Math.ceil(p.distanceTo(q) / 0.16)); for (let u = 1; u <= steps; u++) { v.lerpVectors(q, p, u / steps); put(v.x, v.y, v.z, g, LIFE.blade); } });
            last[i] = now; on = true;
          } else last[i] = null;
        });
        dots.visible = on; geo.attributes.position.needsUpdate = geo.attributes.aCol.needsUpdate = true;
      }
    },
  };
  return X;
}
