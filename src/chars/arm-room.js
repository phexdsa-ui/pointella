// Room for the arms over wide clothes (docs/characters.md, "What swings"; Phex: "her arms swing through the coat"): the moves are
// recorded without a coat, so a hanging hand sinks into its wide hips. An arm that would dip in is turned out at the shoulder, by as much
// as it takes and no more.
//   const room = armRoom(mesh, coat, { net })     mesh: the rigged body, coat: a SkinnedMesh on its skeleton, both at rest, facing +z; net():
//                 the swinging points of the coat (swing.js, at: { now, aim1 } in the world), which its legs push further out than it hangs at rest
//     .step(dt)     after the pose, before the twist bones and the cloth; dt 0: at once. Returns the two turns, left and right, in radians
import * as THREE from 'three';

export const ROOM = {
  bars: [['Forearm', 'Hand', 0.5, 0.36], ['Forearm', 'Hand', 0.95, 0.36], ['Hand', 'Mid1', 1, 0.24], ['Hand', 'Mid1', 1.9, 0.16]], // where an arm is looked at: from, to, how far along, how thick (a sleeve's end is wide)
  free: 0.12,            // this much between arm and coat, world units (a character is 10 tall): a thumb and a sleeve's end stick out. [left, right] when they differ
  most: 0.42,            // no arm is turned further out than this
  out: 0.07, back: 0.2,  // seconds: how soon it is out of the way, and back again; a soft spring, so no arm starts with a jerk
  cross: [1.1, 1.7],     // a hand this deep is not beside her but before or behind her: left alone, from the one to the other
};
const CELL = 0.2, ARM = /Upperarm|Forearm|Elbow|Hand|Thumb|Index|Mid|Ring|Pinky/;

export function armRoom(mesh, coat, opts = {}) {
  const S = { ...ROOM, ...opts }, by = Object.fromEntries(mesh.skeleton.bones.map((b) => [b.name, b])), hip = by.Hip, v = new THREE.Vector3(), w = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Quaternion(), ax = new THREE.Vector3();
  mesh.updateWorldMatrix(true, false); const home = hip.matrixWorld.clone(); // where the hip is at rest: the coat is measured there, facing +z
  // how wide the coat is on each side, by height and depth
  const wide = [new Map(), new Map()], key = (y, z) => (Math.round(y / CELL) + 500) * 1000 + Math.round(z / CELL) + 500, G = coat.geometry, P = G.attributes.position, I = G.attributes.skinIndex, W = G.attributes.skinWeight, arm = coat.skeleton.bones.map((b) => ARM.test(b.name));
  for (let i = 0; i < P.count; i++) { let a = 0; for (let k = 0; k < 4; k++) if (arm[I.getComponent(i, k)]) a += W.getComponent(i, k); if (a > 0.2) continue; v.fromBufferAttribute(P, i).applyMatrix4(coat.matrixWorld); const M = wide[v.x > 0 ? 0 : 1], k = key(v.y, v.z); M.set(k, Math.max(M.get(k) ?? 0, Math.abs(v.x))); }
  const at = (M, y, z) => { let s = 0, t = 0; const y0 = Math.floor(y / CELL), z0 = Math.floor(z / CELL); for (const a of [0, 1]) for (const b of [0, 1]) { const x = M.get((y0 + a + 500) * 1000 + z0 + b + 500), k = Math.abs(1 - a - (y / CELL - y0)) * Math.abs(1 - b - (z / CELL - z0)); if (x) { s += x * k; t += k; } } return t > 0.25 ? s / t * Math.min(1, t * 2) : 0; };
  const sides = [['L', 1], ['R', -1]].map(([s, sign], i) => ({ sign, wide: wide[i], up: by[`${s}_Upperarm`], bars: S.bars.map(([a, b, k, r]) => [by[`${s}_${a}`], by[`${s}_${b}`], k, r]).filter(([a, b]) => a && b), turn: 0, speed: 0, room: [S.free].flat()[i] ?? [S.free].flat()[0], led: 0 }));
  // how much further out than at rest the swinging cloth is at a height and depth, from its nearest points
  const swung = (pts, sign, y, z) => { let s = 0, t = 0; for (const e of pts) { if (e[0] * sign < 0.2) continue; const k = 1 / (0.02 + ((e[1] - y) ** 2 + (e[2] - z) ** 2) ** 2); s += e[3] * sign * k; t += k; } return t > 1 ? s / t : 0; };
  return { sides, step(dt) {
    hip.updateWorldMatrix(true, false); m.copy(hip.matrixWorld).invert().premultiply(home); // the world -> where it would be with her at rest
    hip.getWorldQuaternion(q); home.decompose(v, p, w); q.multiply(p.invert()); ax.set(0, 0, 1).applyQuaternion(q).normalize(); // forward, as she stands now
    const pts = dt > 0 && S.net ? S.net().map((e) => { v.copy(e.now).applyMatrix4(m); w.copy(e.aim1).applyMatrix4(m); return [v.x, v.y, v.z, v.x - w.x]; }) : [];
    for (const s of sides) {
      const top = w.setFromMatrixPosition(s.up.matrixWorld).applyMatrix4(m).y; let to = 0;
      for (const [a, b, k, r] of s.bars) { v.setFromMatrixPosition(a.matrixWorld).lerp(w.setFromMatrixPosition(b.matrixWorld), k).applyMatrix4(m); let x = at(s.wide, v.y, v.z); if (!x) continue; x += swung(pts, s.sign, v.y, v.z);
        const need = x + r + s.room - v.x * s.sign; if (need <= 0) continue; const t = Math.max(0, Math.min(1, (need - S.cross[0]) / (S.cross[1] - S.cross[0]))); to = Math.max(to, need * (1 - t * t * (3 - 2 * t)) / Math.max(1.2, top - v.y)); }
      to = Math.min(S.most, to) * (1 - s.led); // led: 0 to 1, how much something else leads this arm (gun/gunplay.js)
      if (dt > 0) { const o = 2 / (to > s.turn ? S.out : S.back), e = Math.exp(-o * dt), d = s.turn - to, k = (s.speed + o * d) * dt; s.speed = (s.speed - o * k) * e; s.turn = Math.max(0, to + (d + k) * e); } else { s.turn = to; s.speed = 0; } if (s.turn < 1e-4) continue;
      q.setFromAxisAngle(ax, s.turn * (1 - s.led) * s.sign); /* at once: what is still on its way back would take the hand off the gun */ s.up.parent.getWorldQuaternion(p); s.up.quaternion.premultiply(p.clone().invert().multiply(q).multiply(p)); s.up.updateMatrixWorld(true);
    }
    return sides.map((s) => s.turn);
  } };
}
