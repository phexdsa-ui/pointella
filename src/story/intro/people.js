// The intro's people (docs/intro.md): our crew and the pirates, whole for whoever the camera comes close to, small models for the rest.
//   const P = await createPeople(scene, { step, around, ready })      ready(id, one): one of them is there, before the next is loaded
//     P.who[id]                          { c (buildTextured), actor, size, eyes }
//     P.put(id, { x, z, yaw, y })        where one stands      P.pose(id, pose, extra)    how; then its eyes follow
//     P.walk(id, move, way)              the pose of a walk after `way` units: the feet stay where they touch the ground
//     P.stood(move, t)  P.walked(id, move, way)      the same as poses, to go softly from one to the other: P.pose(id, mixPose(a, b, k))
//     P.spot(id, bone)                   a bone in the world, [x, y, z]
//     P.swing(dt)   their coats and capes, after they were put and posed; null: after a cut they hang anew; anew: after a jump in time, always the same
//     P.show(ids)                        only these are there     P.shadow(id)  who throws a real shadow (one at most: it is drawn twice)
import * as THREE from 'three';
import { buildTextured } from '../../chars/cast/build-textured.js';
import { RIGGED, dayLook } from '../../chars/cast/rigged.js';
import { createActor, poseAt, clip, mixPose } from '../../chars/moves/play.js';
import { loadMore } from '../../chars/moves/load-more.js';
import { SIZES } from '../fight.js';

export const CAST = [['grimm', { jaw: true }], ['warrior', { jaw: true, look: dayLook('warrior'), phone: true }], ['echo', { small: true }], ['viktor', { small: true }], ['rivet', { small: true }], ['punk-man', { small: true }], ['punk-woman', { small: true, look: dayLook('punk-woman') }]];
const TALL = { ...SIZES, grimm: 1.12, viktor: 1, echo: 0.94, rivet: 0.95 }, DEAD = ['grimm', 'echo', 'viktor', 'rivet'];

export async function createPeople(scene, { step = async () => {}, around, cast = CAST, ready = null }) {
  await loadMore(); const who = {}, v = new THREE.Vector3(), m = new THREE.Matrix4();
  for (const [i, [id, how]] of cast.entries()) {
    const home = new THREE.Group(), c = await buildTextured(home, id, { ...how, step: (at, text) => step((i + at) / cast.length, text) }); c.highlights.removeFromParent();
    const one = who[id] = { c, home, actor: createActor(c), size: TALL[id] ?? 1, eyes: null }; scene.add(home); home.visible = false; ready?.(id, one);
    home.traverse((o) => { if (!o.isMesh || !o.visible) return; o.receiveShadow = !how.small; o.castShadow = false; o.material.envMap = around; o.material.envMapIntensity = 0.7; if (!c.worn?.meshes.includes(o)) o.material.side = THREE.FrontSide; if (how.small) o.material.emissiveIntensity = 0; else o.material.emissiveIntensity = id === 'grimm' ? 7 : 1; });
    if (how.small && DEAD.includes(id)) { // the small models have no picture of their glowing eyes: two sparks, tied to the head
      const T = RIGGED[id].tune?.marks?.eyes, head = c.rest.order.find((b) => b.name === 'Head'); head.updateWorldMatrix(true, false); m.copy(head.matrixWorld).invert();
      if (T) { one.eyes = T.map((e) => new THREE.Vector3(c.nose[0] + (e[0] + e[2]) / 2, c.nose[1] + (e[1] + e[3]) / 2, c.nose[2] - 0.12).applyMatrix4(m)); one.head = head; }
    }
  }
  const P = {
    who,
    show(ids) { for (const [id, o] of Object.entries(who)) o.home.visible = ids.includes(id); },
    shadow(id) { for (const [k, o] of Object.entries(who)) o.home.traverse((x) => { if (x.isMesh && x.visible) x.castShadow = k === id; }); },
    put(id, { x = 0, y = 0, z = 0, yaw = 0 }) { const o = who[id]; o.home.scale.setScalar(o.size); o.home.position.set(x, y - o.actor.floor * o.size, z); o.home.rotation.y = yaw; o.home.updateMatrixWorld(true); },
    pose(id, pose, extra) { const o = who[id]; o.actor.apply(pose, extra); },
    stood(move, t) { const p = poseAt(move, t % clip(move).secs); p.hip[0] = p.hip[2] = 0; return p; },
    stand(id, move, t, extra) { P.pose(id, P.stood(move, t), extra); },
    walked(id, move, way) { const o = who[id], w = clip(move), n = way / (w.stride * o.actor.leg * o.size), f = ((n % 1) + 1) % 1, p = poseAt(move, f * w.secs * 0.9999); p.hip[2] -= f * w.stride; return p; },
    walk(id, move, way, extra) { P.pose(id, P.walked(id, move, way), extra); },
    swing(dt, anew = false) { for (const o of Object.values(who)) if (o.c.worn) { if (!o.home.visible) { o.away = true; continue; } const fresh = dt === null || o.away; o.away = false; if (fresh) o.c.worn.rest(null, anew); o.c.worn.swing.fit({ size: o.size, floor: 0 }); o.c.update({ dt: fresh ? 1 / 60 : dt }); } },
    spot(id, bone) { const o = who[id]; return v.copy(o.actor.spot(bone)).applyMatrix4(o.home.matrixWorld).toArray(); },
    eyes(id) { const o = who[id]; if (!o.eyes || !o.home.visible) return []; o.head.updateWorldMatrix(true, false); return o.eyes.map((e) => v.copy(e).applyMatrix4(o.head.matrixWorld).toArray()); },
  };
  return P;
}
