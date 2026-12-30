// The dressing room (docs/brawl.md, "The dressing room"): one fighter in 3D wearing what is picked, or the ships of the fleet, beside
// the panel. It borrows the fight's own scene, camera and models, so nothing is loaded twice and what you see is what fights.
//   const r = createRoom({ scene, cam, lamps })
//     r.show({ body } | { ships })   one of the two stands there (ships: hyper.js .models); null: nothing yet
//     r.look(slot)                   the camera goes to where that piece sits ('head', 'back', ...), then back to all of it
//     r.turn(dx)                     a drag, in pixels
//     r.frame(dt, { width, height, box, colour })   places everything; box: the free part of the picture beside the panel, in pixels
//     r.leave()                      gives the scene back as it was
//     r.what, r.yaw, r.slot                  how far it is turned; what the camera looks at (null: all of it)
import * as THREE from 'three';
import { alone } from './picture.js';

const FRONT = 0.42, STAY = 1.9, SWAY = 0.12; // how it stands turned; seconds at a piece; a slow sway
// where the camera goes for a piece: turned by, how much of the body's height it shows, the bone in its middle
const SPOTS = { head: [0.3, 0.42, 'Head'], shoulders: [0.5, 0.55, 'Spine02'], back: [Math.PI - 0.55, 0.85, 'Spine02'], hand: [-0.5, 0.8, 'Hip'], beside: [0.2, 0.75, 'Spine02'] };
// the fleet: the mothership over three of its ships: [ship, x, y, z, how long]
const LINE = [['mothership', 0, 7.6, 0, 9.5], ['cruiser', -3.6, 2.9, 1, 4.6], ['destroyer', 0.1, 1.7, 2.6, 4.6], ['dart', 3.7, 2.9, 1, 3]];
const near = (a, b, k) => a + (b - a) * k, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createRoom({ scene, cam, lamps }) {
  const dots = []; for (const [r, n] of [[2.6, 60], [3.1, 90]]) for (let i = 0; i < n; i++) dots.push(Math.cos(i / n * Math.PI * 2) * r, 0.03, Math.sin(i / n * Math.PI * 2) * r);
  const ground = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(dots, 3)), new THREE.PointsMaterial({ size: 0.11, transparent: true, depthWrite: false }));
  let back = null, what = null, at = null, t = 0, left = 0, own = false;
  const R = {
    yaw: FRONT, slot: null, get what() { return what; },
    show(next) { R.free(); what = next; at = null; R.slot = null; R.yaw = FRONT; own = false; if (!what) return; scene.add(ground); back = alone(scene, ground, ...(what.body ? [what.body.c.place] : Object.values(what.ships))); },
    look(slot) { R.slot = SPOTS[slot] ? slot : null; left = STAY; own = false; },
    turn(dx) { R.yaw += dx * 0.012; own = true; R.slot = null; },
    free() { back?.(); back = null; scene.remove(ground); },
    leave() { R.free(); if (what?.ships) for (const o of Object.values(what.ships)) o.visible = false; what?.body?.reset(); what = null; cam.clearViewOffset(); },
    frame(dt, { width, height, box, colour }) {
      if (!what) return; t += dt; if (R.slot && (left -= dt) <= 0) R.slot = null;
      ground.material.color.set(colour); const S = what.body && R.slot ? SPOTS[R.slot] : null, k = 1 - Math.exp(-dt * 7);
      if (!own) R.yaw += wrap((S ? S[0] : FRONT) - R.yaw) * k; // turned by hand it stays so until the next piece
      let mid = 5, tall = 12.5, wide = 11;
      if (what.body) {
        const B = what.body; B.stand(dt, R.yaw + Math.sin(t * 0.7) * SWAY); const h = B.c.h * B.size; mid = S ? near(B.spot(S[2])[1], h * 0.5, 0.15) : h * 0.53; tall = h * (S ? S[1] : 1.22); wide = tall * 0.62;
        if (B.c.outfit) { if (B.c.outfit.grips) B.c.actor.grip('R'); B.c.outfit.tick(t); } if (B.c.worn || B.c.highlights.visible) B.c.update({ dt });
      } else for (const [id, x, y, z, long] of LINE) {
        const o = what.ships[id], a = R.yaw + t * 0.25 + 0.6; if (!o) continue;
        o.visible = true; o.scale.setScalar(long); o.position.set(x, y + Math.sin(t * 1.1 + x) * 0.12, z); o.rotation.set(0.32, a, 0, 'XYZ');
      }
      if (!what.body) for (const [id, o] of Object.entries(what.ships)) if (!LINE.some((l) => l[0] === id)) o.visible = false;
      // the middle of the free box is the middle of the view
      const f = Math.tan(cam.fov * Math.PI / 360), dist = Math.max(tall * height / box.height, wide * height / box.width) / 2 / f; at = at ? [near(at[0], mid, k), near(at[1], dist, k)] : [mid, dist];
      cam.setViewOffset(width, height, width / 2 - (box.left + box.width / 2), height / 2 - (box.top + box.height / 2), width, height);
      cam.position.set(0, at[0] + at[1] * 0.07, at[1]); cam.lookAt(0, at[0], 0); lamps.position.set(0, 0, 0); lamps.rotation.y = 0;
    },
  };
  return R;
}
