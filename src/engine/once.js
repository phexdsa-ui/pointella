// Worked out once a picture, however often it is drawn in it (docs/engine.md, "What runs where"): a mirror floor, the shadows and the picture itself draw the same scene,
// and three.js works out every bone's place anew for each of them, and hands every skeleton to the graphics card again.
//   settle(scene)              every place in it, once, without whatever is hidden; from here on drawing doesn't do it again. Call it when all stands where it belongs, before the first drawing
//   const o = oncePerPicture(root)   the skeletons in it (when they are final) go to the graphics card once until the next o.next()
//   turnsOnly(bones)           their .rotation is no longer kept beside their .quaternion: three.js works out three angles each time a bone turns, and nobody asks a moving skeleton for them. Writing .rotation still turns the bone
export function settle(scene) { scene.matrixWorldAutoUpdate = false; places(scene, false); }
function places(o, force) {
  if (o.matrixAutoUpdate) o.updateMatrix();
  if (o.matrixWorldNeedsUpdate || force) { if (o.parent) o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix); else o.matrixWorld.copy(o.matrix); o.matrixWorldNeedsUpdate = false; force = true; }
  const l = o.children; for (let i = 0; i < l.length; i++) if (l[i].visible) places(l[i], force); else if (force) l[i].matrixWorldNeedsUpdate = true; // shown again, it is worked out then
}

export function oncePerPicture(root) {
  let picture = 0; const all = new Set(); root.traverse((o) => { if (o.isSkinnedMesh) all.add(o.skeleton); });
  for (const s of all) { const real = s.update; let done = -1; s.update = () => { if (done === picture && s.boneMatrices) return; done = picture; real.call(s); }; }
  return { get count() { return all.size; }, next() { picture++; } };
}

export function turnsOnly(bones) { for (const b of bones) b.quaternion._onChange(() => {}); }
