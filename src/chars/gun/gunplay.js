// Gunslinger moves (docs/characters.md, "Gunslinger"; Phex: "can we do such gunslinger moves?"): the hand over the holster, a fast draw,
// the revolver spinning on the trigger finger, and back into the holster. The body's move goes on underneath (Idle); the right arm, the
// fingers and the gun are led by code, since a gun that changes between holster, fist and finger can't be recorded as one move.
//   const g = await createGunplay(c)     c: a textured character of buildTextured with finger bones; in any pose if it has its .actor, else at rest
//     .body(t)             before the pose: { x, turns } her hips at t: x to add to pose.hip[0], turns for apply (play.js)
//     .step(t, { arms, swing })   after the pose (flow.apply), before c.update: t seconds in the show, round and round. arms: worn.arms (arm-room.js), swing: worn.swing,
//                          which leaves the gun arm alone as long as it is led here
//     .show(on, { arms })  the holster and the gun are there or not; off: the arm is free again
//     .secs                how long one round is; .now: { hold, spin, k } at the last step: tests
//     .gun, .holster, .straps   the objects; .dispose()
// Places are world units at rest (a character is 10 tall, facing +z, her right side -x), seen from the hip: they go along with it.
import * as THREE from 'three';
import { loadGlb } from '../sample.js';

const V = (...a) => new THREE.Vector3(...a), RAD = Math.PI / 180;
// the revolver's own places (lastword.glb: 1 long, the barrel up y, its sights towards -z)
const GUN = { file: '../gear/models/lastword.glb', size: 1.6, grip: V(0, -0.38, 0.045), guard: V(0, -0.215, -0.012) };
const HIP = { y: -0.1, z: 0.43, off: 0.1, tilt: -90, lean: 0 }; // the holster as in Phex's picture ("seriously there it should be"): upright on the outside of her right thigh, the grip to the back. Where the trigger guard is, how far off the leg, how the barrel hangs, how much it follows the slant of her leg
const BELT = 0.98; // how high the belt is
const CANT = HIP.tilt + 86, hung = (up, share = 1) => up + CANT * share, out = (d, x = 0, z = 0) => [x, -Math.sin(HIP.tilt * Math.PI / 180) * d, -Math.cos(HIP.tilt * Math.PI / 180) * d + z]; // the hand turns with the holster (share: how much of it), and the gun comes out along its barrel
const AHEAD = HIP.z - 0.06, ABOVE = HIP.y + 0.28, free = (x, y, z, k = 1) => [x, y - ABOVE * k, z - AHEAD * k]; // places that belong to her body, not to the holster (k: how much)
// The show: at a time, where the guard is (off the holster), where the barrel points (degrees up, and to her left), how closed the fingers and
// the trigger finger are, and how much the arm is led (k). Times from films of trick shooters: a draw takes 0.15 s, a spin a third of one
const KEYS = [
  { t: 0, k: 0, at: [-0.2, 0.3, 0.3], up: -60, side: 0, fist: 0.25, finger: 0.25 },
  { t: 0.15, k: 0, at: [-0.2, 0.3, 0.3], up: -60, side: 0, fist: 0.25, finger: 0.25 },
  { t: 0.45, k: 1, at: free(0.5, 0.45, 1.2), up: -45, side: 10, fist: 0.2, finger: 0.2 }, // to the front edge
  { t: 0.56, k: 1, at: free(0.45, 0.42, 1.12), up: -45, side: 10, fist: 0.75, finger: 0.6 }, // takes it
  { t: 0.74, k: 1, at: free(-0.55, 0.5, 0.75, 1), up: -50, side: 0, fist: 0.75, finger: 0.6 }, // round her hip
  { t: 0.95, k: 1, at: free(-0.55, 0.45, -0.45, 1), up: -65, side: -10, fist: 0.7, finger: 0.6 }, // behind the holster
  { t: 1.08, k: 1, at: free(-0.5, 0.42, -0.5, 1), up: -65, side: -10, fist: 0.2, finger: 0.2 }, // lets go
  { t: 1.4, k: 1, at: [-0.14, 0.3, 0.34], up: hung(-62, 0.6), side: 4, fist: 0.12, finger: 0.05 }, // the hand hovers
  { t: 1.9, k: 1, at: [-0.14, 0.27, 0.32], up: hung(-62, 0.6), side: 4, fist: 0.16, finger: 0.05 },
  { t: 1.98, k: 1, at: [0, 0, 0], up: HIP.tilt, side: 0, fist: 0.85, finger: 0.2 }, // the grip
  { t: 2.06, k: 1, at: out(0.85, -0.1), up: hung(-72), side: 0, fist: 0.95, finger: 0.3 }, // out
  { t: 2.15, k: 1, at: free(-0.2, 0.95, 1.35), up: 2, side: 0, fist: 1, finger: 0.55 }, // level
  { t: 2.22, k: 1, at: free(-0.2, 1.08, 1.12), up: 21, side: 0, fist: 1, finger: 0.75 }, // the kick of a shot
  { t: 2.4, k: 1, at: free(-0.2, 0.95, 1.35), up: 1, side: 0, fist: 1, finger: 0.5 },
  { t: 2.75, k: 1, at: free(-0.2, 0.95, 1.4), up: 0, side: 0, fist: 0.9, finger: 0.5 },
  { t: 2.91, k: 1, at: free(-0.24, 1.15, 1.45), up: 12, side: 0, fist: 0.15, finger: 0.55 }, // the fist opens, the gun turns
  { t: 3.55, k: 1, at: free(-0.24, 1.2, 1.3), up: 8, side: 0, fist: 0.12, finger: 0.55 },
  { t: 3.8, k: 1, at: free(-0.24, 1.05, 1.35), up: 4, side: 0, fist: 0.8, finger: 0.5 }, // caught in the fist
  { t: 4.02, k: 1, at: free(-0.2, 1.05, 1.4), up: 4, side: 8, roll: 90, fist: 0.12, finger: 0.1 }, // turned over: it lies on the open palm
  { t: 4.8, k: 1, at: free(-0.2, 1.12, 1.4), up: 4, side: 8, roll: 90, fist: 0.06, finger: 0.05 }, // and spins there
  { t: 4.98, k: 1, at: free(-0.2, 1.05, 1.3), up: 2, side: 4, roll: 60, fist: 0.9, finger: 0.4 }, // the hand closes round the grip
  { t: 5.29, k: 1, at: [-0.05, 1.1, 0.35], up: -60, side: 0, fist: 0.75, finger: 0.4 }, // caught over the holster
  { t: 5.41, k: 1, at: out(0.8), up: HIP.tilt, side: 0, fist: 0.95, finger: 0.3 },
  { t: 5.59, k: 1, at: [0, 0, 0], up: HIP.tilt, side: 0, fist: 0.9, finger: 0.2 }, // back in
  { t: 5.77, k: 1, at: [0, 0, 0.02], up: hung(-84), side: 0, fist: 0.3, finger: 0.1 },
  { t: 6, k: 1, at: [-0.2, 0.3, 0.35], up: hung(-60, 0.6), side: 6, fist: 0.15, finger: 0.1 },
  { t: 6.24, k: 1, at: [-0.7, 0.7, 0.45], up: -42, side: 0, fist: 0.2, finger: 0.2 }, // out of the way again
  { t: 6.65, k: 0.95, at: [-0.78, 0.75, 0.4], up: -42, side: 0, fist: 0.2, finger: 0.2 },
  { t: 7.2, k: 0, at: [-0.2, 0.3, 0.3], up: -60, side: 0, fist: 0.25, finger: 0.25 },
  { t: 7.9, k: 0, at: [-0.2, 0.3, 0.3], up: -60, side: 0, fist: 0.25, finger: 0.25 },
];
const TAKE = 1.98, LEAVE = 5.65, SPIN = { from: 2.81, to: 3.77, turns: 3 }, PALM = { from: 4.0, to: 4.86, turns: 3, lift: 0.1 }; // in the hand between the first two; on the finger while it spins, forwards; then flat over her open palm, the other way round (lift: how far off it)
// Before that her hips throw the coat back (Phex: "she got to move the coat back with a swing of her hips"): first to her left, then fast to the
// right. x: how far to her left (leg lengths), turn: her right side forward, tip: her left side up (degrees)
const HIPS = [[0.2, 0, 0, 0], [0.55, 0.09, 18, -5], [0.62, 0.06, 13, -3], [0.82, -0.15, -28, 10], [0.98, -0.14, -24, 9], [1.09, -0.11, -19, 7], [1.3, -0.09, -16, 6], [1.8, -0.07, -15, 5], [6, -0.07, -15, 5], // and there she stays, hip out, so the coat does too
  [6.25, -0.12, -20, 7], [6.36, -0.04, -4, 2], [6.52, 0.15, 27, -9], [6.64, 0.14, 25, -8], [7.05, 0.04, 6, -2], [7.4, 0, 0, 0], [7.9, 0, 0, 0]].map(([t, x, turn, tip]) => ({ t, x, turn, tip })); // the second swing, the other way round, throws it closed
// The coat is opened by her hand (Phex: "now the hand is stuck at start. any idea how to approach that different?"): it takes the front edge, the
// cloth follows by its own weight. SWING: the rest of it leans round her too, gently, or its own shape would pull it back over the holster
const SWING = { turn: 1.5, soft: 0.004 };
const GRAB = 0.5, LETS = 1.02, OPENED = 6.3, EDGE = { y: -0.45, up: 0.2, down: 0.75, wide: 3, pinch: 0.9, lie: -0.1, tuck: [0.35, 0.1, -0.1] }; // when her hand takes the coat, lets go, and when it falls closed; where on the edge she takes it (y, and how far up and down from there, wide: lines beside the edge), how close together it is in her hand (pinch, lie), and how far under the coat she tucks it
const STOPPER = 0.34, OPENS = 0.66, CLOSES = 6.36; // how thick the holster is for the coat; till when the coat hangs over it, and from when on it flies round its outside again
const PALM_UP = 1; // which side of the gun is up when the palm is
const FINGERS = ['Index', 'Mid', 'Ring', 'Pinky', 'Thumb'], CURL = [1.2, 1.4, 0.9], POINT = [0.35, 1.0, 0.9];
const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };

const NUM = ['k', 'up', 'side', 'roll', 'fist', 'finger'];
const keyAt = (t) => { const c = curveAt(KEYS, t); return { ...Object.fromEntries(NUM.map((n) => [n, c((e) => e[n] ?? 0)])), at: V(...[0, 1, 2].map((n) => c((e) => e.at[n]))) }; };
const hipsAt = (t) => { const c = curveAt(HIPS, t); return Object.fromEntries(['x', 'turn', 'tip'].map((n) => [n, c((e) => e[n])])); };
function curveAt(KEYS, t) { // a curve through the keys that never swings past them
  let i = 0; while (i < KEYS.length - 2 && t >= KEYS[i + 1].t) i++; const a = KEYS[i], b = KEYS[i + 1], z = KEYS[Math.max(0, i - 1)], c = KEYS[Math.min(KEYS.length - 1, i + 2)], long = b.t - a.t, x = Math.max(0, Math.min(1, (t - a.t) / long));
  const curve = (f) => { const p = f(a), q = f(b), slope = (u, v, w, tu, tv, tw) => { const s = (v - u) / (tv - tu || 1), r = (w - v) / (tw - tv || 1); return s * r <= 0 ? 0 : 2 * s * r / (s + r); }, m = slope(f(z), p, q, z.t, a.t, b.t), n = slope(p, q, f(c), a.t, b.t, c.t), x2 = x * x, x3 = x2 * x; return (2 * x3 - 3 * x2 + 1) * p + (x3 - 2 * x2 + x) * long * m + (3 * x2 - 2 * x3) * q + (x3 - x2) * long * n; };
  return curve;
}

export const SHOT = 2.16; // when it goes off: level, just before the kick
const SMOKE = { puffs: 16, secs: 1.7 };

// The shot: a flash for two pictures and smoke that shoots out, slows down, grows and rises. Everything follows from the time since the shot,
// so it looks the same at any frame rate. In her world (stage), so the smoke stays where it was when the gun moves on
function makeShot(stage, size) {
  const dot = (stops) => { const k = document.createElement('canvas'); k.width = k.height = 64; const x = k.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); stops.forEach(([at, c]) => g.addColorStop(at, c)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; return t; };
  const soft = dot([[0, 'rgba(255,255,255,0.75)'], [0.45, 'rgba(255,255,255,0.32)'], [1, 'rgba(255,255,255,0)']]), hot = dot([[0, 'rgba(255,255,255,1)'], [0.25, 'rgba(255,214,130,0.95)'], [0.6, 'rgba(255,120,30,0.35)'], [1, 'rgba(255,90,0,0)']]);
  const sprite = (map, more) => { const o = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, ...more })); o.visible = false; o.frustumCulled = false; stage.add(o); return o; };
  const rand = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }; // the same smoke each time
  const puffs = Array.from({ length: SMOKE.puffs }, (_, i) => ({ o: sprite(soft, { color: 0xb9bcc6, rotation: rand(i, 1) * 6 }), fast: 0.05 + 1.65 * rand(i, 2), off: V(rand(i, 3) - 0.5, rand(i, 4) - 0.5, rand(i, 5) - 0.5), late: rand(i, 6) * 0.06, big: 0.5 + rand(i, 7) * 0.6 })), flash = [0, 1, 2].map(() => sprite(hot, { blending: THREE.AdditiveBlending }));
  const from = V(), way = V(); let known = false;
  return {
    get smoke() { return puffs.filter((p) => p.o.visible).length; }, get flash() { return flash[0].visible; }, from,
    step(t, muzzle) { // t: seconds since the shot (below 0: not yet), muzzle(from, way): where the barrel ends and points, in stage
      if (t < 0 || t > SMOKE.secs) { if (t < 0) known = false; for (const o of [...flash, ...puffs.map((p) => p.o)]) o.visible = false; return; }
      if (!known) { muzzle(from, way); known = true; }
      flash.forEach((o, i) => { o.visible = t < 0.05; o.position.copy(from).addScaledVector(way, (0.12 + i * 0.22) * size); o.scale.setScalar((0.62 - i * 0.16) * size); });
      for (const p of puffs) { const x = t - p.late, k = x / (SMOKE.secs - p.late); p.o.visible = x > 0 && k < 1; if (!p.o.visible) continue;
        const gone = 1 - Math.exp(-x * 5); p.o.position.copy(from).addScaledVector(way, p.fast * gone * size * 0.75).addScaledVector(p.off, (0.12 + 0.75 * gone) * size * 0.6); p.o.position.y += 0.42 * x * x * size; // it rises
        p.o.scale.setScalar(size * p.big * (0.2 + 0.95 * Math.sqrt(k))); p.o.material.opacity = 0.62 * (1 - k) ** 1.6; }
    },
    dispose() { for (const o of [...flash, ...puffs.map((p) => p.o)]) { o.removeFromParent(); o.material.dispose(); } soft.dispose(); hot.dispose(); },
  };
}

export async function createGunplay(c) {
  const model = await loadGlb(new URL(GUN.file, import.meta.url).href); c.actor?.home(); // she may be in the middle of a move
  const mesh = c.mesh, stage = mesh.parent, B = Object.fromEntries(mesh.skeleton.bones.map((b) => [b.name, b])), P = (n) => B[n].getWorldPosition(V()); mesh.updateWorldMatrix(true, true);
  model.position.copy(GUN.guard).negate(); // turned about its trigger guard
  const gun = new THREE.Group(); gun.name = 'gun'; gun.add(model); gun.scale.setScalar(GUN.size); model.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; o.frustumCulled = false; } });
  const hip = B.Hip, hipRest = hip.matrixWorld.clone(), hand = B.R_Hand, skin = c.model ?? mesh, K = GUN.size;
  // her skin at rest
  const pts = (() => { const A = skin.geometry.attributes.position, v = V(), out = new Float32Array(A.count * 3); for (let i = 0; i < A.count; i++) v.fromBufferAttribute(A, i).applyMatrix4(skin.matrixWorld).toArray(out, i * 3); return out; })();
  const legs = (() => { const I = skin.geometry.attributes.skinIndex, W = skin.geometry.attributes.skinWeight, is = mesh.skeleton.bones.map((b) => /Hip|Thigh|Calf|Waist/.test(b.name)), out = new Uint8Array(I.count); for (let i = 0; i < I.count; i++) { let w = 0; for (let k = 0; k < 4; k++) if (is[I.getComponent(i, k)]) w += W.getComponent(i, k); out[i] = w > 0.5 ? 1 : 0; } return out; })(); // not her hands, which hang beside them
  const side = (y, z = HIP.z, wide = 0.2, r = 0.12) => { let x = 0; for (let i = 0; i < pts.length; i += 3) if (legs[i / 3] && pts[i] < x && Math.abs(pts[i + 1] - y) < r && Math.abs(pts[i + 2] - z) < wide) x = pts[i]; return x; };
  const thigh = B.R_Thigh, thighRest = thigh.matrixWorld.clone(), way = { y: Math.sin(HIP.tilt * RAD), z: Math.cos(HIP.tilt * RAD) }, by = (d) => side(HIP.y + way.y * d, HIP.z + way.z * d), // her skin beside the barrel, d along it
    lean = Math.atan2(by(1) - by(0), -way.y) * HIP.lean, home = V(Math.min(...[-0.2, 0, 0.25, 0.5, 0.75, 1, 1.15].map((d) => by(d) + way.y * d * Math.tan(lean))) - HIP.off, HIP.y, HIP.z), slant = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -lean);
  const aim = (up, side, out = new THREE.Quaternion()) => out.setFromEuler(new THREE.Euler(0, side * RAD, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), (90 - up) * RAD));

  // the hand at rest: the fingers' way, the line across the knuckles to the thumb, and the middle of the closed fist
  const f1 = P('R_Index1'), f4 = P('R_Pinky1'), wrist = P('R_Hand'), mid = f1.clone().add(f4).multiplyScalar(0.5), along = mid.clone().sub(wrist).normalize(), across = f1.clone().sub(f4), broad = across.length(); across.addScaledVector(along, -across.dot(along)).normalize();
  const palm = across.clone().cross(along).normalize(); if (palm.dot(P('R_Thumb3').sub(f1)) < 0) palm.negate();
  const fistAt = mid.clone().addScaledVector(palm, broad * 0.42).addScaledVector(along, broad * 0.12), toHand = hand.matrixWorld.clone().invert(), handQ = hand.getWorldQuaternion(new THREE.Quaternion()), un = handQ.clone().invert();
  // the gun in the fist: barrel along the fingers, sights to the thumb. Its turn and its guard's place, seen from the hand
  const y = along.clone(), z = across.clone().negate(), held = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(z), y, z)), heldIn = un.clone().multiply(held), guardIn = fistAt.clone().add(GUN.guard.clone().sub(GUN.grip).multiplyScalar(K).applyQuaternion(held)).sub(wrist).applyQuaternion(un);
  const bend = along.clone().cross(palm).normalize(), fingers = FINGERS.flatMap((f) => [1, 2, 3].map((k) => { const b = B[`R_${f}${k}`]; return b && { b, f, k, rest: b.quaternion.clone(), axis: bend.clone().applyQuaternion(b.getWorldQuaternion(new THREE.Quaternion()).invert()) }; })).filter(Boolean);
  const long1 = P('R_Upperarm').distanceTo(P('R_Forearm')), long2 = P('R_Forearm').distanceTo(wrist);

  const homeQ = slant.clone().multiply(aim(HIP.tilt, 0)), { belt, holster, straps } = makeHolster(pts, home, homeQ, legs, skin, mesh.skeleton); stage.attach(belt); hip.attach(belt); stage.attach(holster); thigh.attach(holster); skin.parent.add(straps);
  // under the closed coat the holster is drawn as if it lay a little further in (only its depth): on a quick step its tip would show through for a picture
  const behindCoat = { value: 0 }, sunk = new Map(); for (const part of [holster, straps]) part.traverse((o) => { if (!o.isMesh) return; if (!sunk.has(o.material)) { const m = o.material.clone(); m.onBeforeCompile = (s) => { s.uniforms.behindCoat = behindCoat; s.vertexShader = `uniform float behindCoat;\n${s.vertexShader}`.replace('#include <project_vertex>', '#include <project_vertex>\n { vec4 far = projectionMatrix * (mvPosition - vec4(0.0, 0.0, behindCoat, 0.0)); gl_Position.z = far.z / far.w * gl_Position.w; }'); }; sunk.set(o.material, m); } o.material = sunk.get(o.material); });
  const along0 = V(0, 1, 0).applyQuaternion(homeQ), stopper = c.worn?.swing.stopper({ on: 'R_Thigh', a: home.clone().addScaledVector(along0, -0.45), b: home.clone().addScaledVector(along0, 1.25), r: 0, for: 'coat' }); // the coat hangs over it
  stage.add(gun);
  // a fast spin smears: faint copies of the gun over the way it turned since the last picture
  const ghosts = [1, 2, 3, 4].map((i) => { const m = model.clone(); m.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.42 - i * 0.08; o.material.depthWrite = false; o.castShadow = false; } }); const g = new THREE.Group(); g.add(m); g.visible = false; gun.add(g); return g; }); let last = 0;
  let edge = null; const front = (swing) => { // how far the coat's right front edge is in front of the holster
    edge ??= (swing?.at ?? []).filter((x) => { const r = x.home.clone().applyMatrix4(x.L.at0); return x.p.name === 'coat' && x.i > 1 && x.i < 5 && r.x < -0.1 && r.z > 0.5; }); if (!edge.length) return 1;
    let z = 0; for (const x of edge) z += a.copy(x.now).applyMatrix4(MI).z; return z / edge.length - HIP.z; };
  const muzzle = (() => { const v = V(), sum = V(); let n = 0; gun.updateMatrixWorld(true); const g = gun.matrixWorld.clone().invert(), all = []; model.traverse((o) => { if (o.isMesh) { const A = o.geometry.attributes.position; for (let i = 0; i < A.count; i++) all.push(v.fromBufferAttribute(A, i).applyMatrix4(o.matrixWorld).applyMatrix4(g).clone()); } }); // the far end of the barrel
    const top = all.reduce((m, x) => Math.max(m, x.y), -9); for (const x of all) if (x.y > top - 0.02) { sum.add(x); n++; } return sum.divideScalar(n).setY(top); })();
  const shot = makeShot(stage, 1 / stage.getWorldScale(V()).x);
  const M = new THREE.Matrix4(), MI = new THREE.Matrix4(), MT = new THREE.Matrix4(), thighQ = new THREE.Quaternion(), restT = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(thighRest)), hipQ = new THREE.Quaternion(), restQ = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(hipRest)), q = new THREE.Quaternion(), p = new THREE.Quaternion(), a = V(), b = V(), e = V(), g = V();
  const moveBy = () => { hip.updateWorldMatrix(true, false); M.copy(hipRest).invert().premultiply(hip.matrixWorld); MI.copy(M).invert(); hipQ.setFromRotationMatrix(new THREE.Matrix4().extractRotation(hip.matrixWorld)).multiply(restQ.clone().invert());
    MT.copy(thighRest).invert().premultiply(thigh.matrixWorld); thighQ.setFromRotationMatrix(new THREE.Matrix4().extractRotation(thigh.matrixWorld)).multiply(restT.clone().invert()); };
  const setWorld = (bone, to) => { bone.quaternion.copy(bone.parent.getWorldQuaternion(p).invert().multiply(to)); bone.updateMatrixWorld(true); };
  const place = (at, turn) => { stage.updateWorldMatrix(true, false); gun.position.copy(stage.worldToLocal(at.clone())); gun.quaternion.copy(stage.getWorldQuaternion(p).invert().multiply(turn)); gun.scale.setScalar(K / stage.getWorldScale(a).x); gun.updateMatrixWorld(true); };
  const inHolster = () => place(home.clone().applyMatrix4(MT), thighQ.clone().multiply(homeQ));

  function lead(to, turn, k) { // the arm: the wrist to `to`, the elbow out to her side and back, the hand turned to `turn`
    const up = B.R_Upperarm, fore = B.R_Forearm, was = [up, fore, hand].map((x) => x.quaternion.clone()); up.getWorldPosition(a); const d = b.copy(to).sub(a), l = Math.min(d.length(), (long1 + long2) * 0.995); d.normalize();
    const along1 = (long1 ** 2 - long2 ** 2 + l * l) / (2 * l), off = Math.sqrt(Math.max(0, long1 ** 2 - along1 ** 2)); e.set(-0.55, -0.35, -1).applyQuaternion(hipQ); e.addScaledVector(d, -e.dot(d)).normalize(); const elbow = g.copy(a).addScaledVector(d, along1).addScaledVector(e, off).clone();
    const swing = (bone, end, goal) => { const o = bone.getWorldPosition(V()), x = end.getWorldPosition(V()).sub(o).normalize(), w = goal.clone().sub(o).normalize(); setWorld(bone, new THREE.Quaternion().setFromUnitVectors(x, w).multiply(bone.getWorldQuaternion(new THREE.Quaternion()))); };
    swing(up, fore, elbow); swing(fore, hand, a.clone().addScaledVector(b.copy(to).sub(a).normalize(), l)); setWorld(hand, turn);
    if (k < 1) { [up, fore, hand].forEach((x, i) => { x.quaternion.copy(was[i].slerp(x.quaternion.clone(), k)); }); up.updateMatrixWorld(true); }
  }

  // her hand takes the coat's front edge, pulls it round her hip and tucks it in behind the holster; there it stays till the second hip swing
  let hold = null; const edgeHold = () => hold, handAt = (t, out) => { const s = keyAt(t); return out.copy(home).add(s.at).applyMatrix4(M); };
  function takes(t, swing) {
    if (!swing) return; hold ??= (() => { const all = swing.at.filter((x) => x.p.name === 'coat'), last = all[0].p.lines.length - 1, at = (x) => x.home.clone().applyMatrix4(x.L.at0); all.forEach((x) => { x.line = x.p.lines.indexOf(x.L); });
      const y = EDGE.y, pts = all.filter((x) => x.line >= last - EDGE.wide && x.i && at(x).y < y + EDGE.up && at(x).y > y - EDGE.down), g = swing.grip(pts); for (const o of g.points) o.off.set(0, (at(o.x).y - y) * EDGE.pinch, (last - o.x.line) * EDGE.lie); return g; })();
    hold.k = t < GRAB ? 0 : t < GRAB + 0.1 ? (t - GRAB) / 0.1 : t < OPENED ? 1 : Math.max(0, 1 - (t - OPENED) / 0.06); hold.k = hold.k < 1 ? hold.k * hold.k * 0.5 : 1; handAt(Math.min(t, LETS), hold.at); hold.at.addScaledVector(V(...EDGE.tuck).applyQuaternion(hipQ), ease((t - 0.8) / 0.3)); swing.sweep('coat', -1, t < OPENED ? ease((t - GRAB - 0.1) / 0.4) : 1 - ease((t - OPENED) / 0.2), SWING.turn, SWING.soft);
  }

  let left = 0, lastT = 0; // she walks off in the middle of the show: what is left of it (1 to 0) and where it was
  const G = {
    gun, holster, straps, shot, fired: 0, secs: KEYS.at(-1).t, now: { hold: false, spin: 0, palm: 0, k: 0 }, KEYS,
    body(t) { const w = t === null ? ease(left) : 1, h = { ...hipsAt((((t ?? lastT) % G.secs) + G.secs) % G.secs) }; if (!w) return null; for (const x of ['x', 'tip', 'turn']) h[x] *= w; const leg = [[0, 0, 1, -h.tip * RAD], [0, 1, 0, -h.turn * RAD]]; return { x: h.x, turns: { Hip: [[0, 1, 0, h.turn * RAD], [0, 0, 1, h.tip * RAD]], Waist: [[0, 0, 1, -h.tip * 1.2 * RAD], [0, 1, 0, -h.turn * 0.75 * RAD]], L_Thigh: leg, R_Thigh: leg } }; },
    step(t, { arms = null, swing = null, dt = 1 / 60 } = {}) { // t null: she only wears it, the gun in the holster, while another move goes on
      const wears = t === null; left = wears ? Math.max(0, left - dt / 0.3) : 1; moveBy();
      if (wears && !left) { if (arms) arms.sides[1].led = 0; if (edgeHold()) edgeHold().k = 0; swing?.sweep('coat', -1, 0, SWING.turn, SWING.soft); if (stopper) { const over = front(swing) > 0.12; stopper.r = over ? STOPPER : 0; stopper.limb = over; } behindCoat.value = 0.06; /* a run blows the coat back behind the holster: it may fall closed again */ inHolster(); shot.step(-1); for (const o of ghosts) o.visible = false; last = 0; G.now = { hold: false, spin: 0, palm: 0, k: 0 }; return; }
      const before = lastT; t = lastT = (((t ?? lastT) % G.secs) + G.secs) % G.secs; if (!wears && before < SHOT && t >= SHOT && t - before < 1.5) G.fired++; // it went off since the last picture (a slow machine's pictures lie far apart; a longer way is a jump in time)
      const fade = wears ? ease(left) : 1, s = keyAt(t), k = s.k * fade, h = hipsAt(t); if (arms) arms.sides[1].led = k; { takes(wears ? G.secs : t, swing); if (stopper) { // the coat's front edge says where the coat is: in front, it hangs over the holster, behind, it stays there, and in between the holster is not in its way (on a slow phone the coat comes later than the moment says)
        const z = front(swing), before = z > 0.12 || t < OPENS || t > CLOSES, behind = !before && z < -0.12; stopper.r = STOPPER * (before ? 1 : 0); stopper.limb = !behind; behindCoat.value = t < OPENS || t > CLOSES + 0.3 ? 0.06 : 0; } }
      const by = 1 - ease(s.at.length() / 0.9), turn = hipQ.clone().multiply(aim(s.up, s.side - h.turn)).slerp(thighQ.clone().multiply(slant).multiply(aim(s.up, s.side)), by), rolled = turn.clone().multiply(q.setFromAxisAngle(V(0, 1, 0), s.roll * RAD)), palmQ = rolled.multiply(heldIn.clone().invert()), at = home.clone().add(s.at).applyMatrix4(M).lerp(home.clone().add(s.at).applyMatrix4(MT), by); // near the holster it goes with her thigh, else with her hips
      if (k > 0) lead(at.clone().sub(guardIn.clone().applyQuaternion(palmQ)), palmQ, k);
      for (const f of fingers) { const own = f.f === 'Index', to = own ? POINT[f.k - 1] * s.finger * 1.6 : CURL[f.k - 1] * s.fist * (f.f === 'Thumb' ? 0.45 : 1); q.setFromAxisAngle(f.axis, to); f.b.quaternion.copy(f.rest).multiply(q); } hand.updateMatrixWorld(true);
      const hold = t >= TAKE && t < LEAVE; let spin = 0, flat = 0;
      if (!hold) inHolster(); else {
        const x = (t - SPIN.from) / (SPIN.to - SPIN.from), on = ease((t - SPIN.from + 0.1) / 0.12) * (1 - ease((t - SPIN.to) / 0.1)); spin = x <= 0 || x >= 1 ? 0 : SPIN.turns * 360 * (0.25 * ease(x) + 0.75 * x);
        hand.getWorldQuaternion(q); const guard = guardIn.clone().applyQuaternion(q).add(hand.getWorldPosition(V())), tip = B.R_Index2.getWorldPosition(V()).lerp(B.R_Index3.getWorldPosition(V()), 1.3); // just past the finger's last joint: beside the other fingers, not through them
        const now = q.clone().multiply(heldIn).multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), spin * RAD)); const y = (t - PALM.from) / (PALM.to - PALM.from), over = ease((t - PALM.from + 0.06) / 0.12) * (1 - ease((t - PALM.to) / 0.08)); if (y > 0 && y < 1) flat = -PALM.turns * 360 * (0.4 * ease(y) + 0.6 * y);
        if (over > 0) { now.multiply(new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), flat * RAD)); guard.addScaledVector(b.set(1, 0, 0).applyQuaternion(now), PALM.lift * PALM_UP * over); }
        place(guard.lerp(tip, on), now);
        const slip = ease((t - LEAVE + 0.08) / 0.08); if (slip > 0) { const from = gun.position.clone(), was = gun.quaternion.clone(); inHolster(); gun.position.lerp(from, 1 - slip); gun.quaternion.slerp(was, 1 - slip); gun.updateMatrixWorld(true); }
      }
      const turned = Math.min(60, Math.abs(spin + flat - last)), way = Math.sign(spin + flat - last); last = spin + flat; ghosts.forEach((o, i) => { o.visible = turned > 5 && (spin > 0 || flat < 0); o.quaternion.setFromAxisAngle(V(1, 0, 0), -way * turned * (i + 1) / 5 * RAD); });
      if (fade < 1) { const from = gun.position.clone(), was = gun.quaternion.clone(); inHolster(); gun.position.lerp(from, fade); gun.quaternion.slerp(was, fade); gun.updateMatrixWorld(true); }
      shot.step(t - SHOT, (from, way) => { gun.updateMatrix(); from.copy(muzzle).applyMatrix4(gun.matrix); way.set(0, 1, 0).applyQuaternion(gun.quaternion); });
      G.now = { hold, spin, palm: -flat, k };
    },
    show(on, { arms = null, swing = null } = {}) { left = 0; if (!on && hold) hold.k = 0; gun.visible = belt.visible = holster.visible = straps.visible = on; if (stopper) { stopper.r = on ? STOPPER : 0; stopper.limb = true; } last = 0; shot.step(-1); if (!on && arms) arms.sides[1].led = 0; G.now = { hold: false, spin: 0, palm: 0, k: 0 }; },
    dispose() { shot.dispose(); if (stopper) stopper.r = 0; for (const o of [gun, belt, holster, straps]) { o.removeFromParent(); o.traverse((x) => { x.geometry?.dispose(); for (const m of [x.material].flat()) { m?.map?.dispose(); m?.dispose(); } }); } },
  };
  moveBy(); inHolster(); return G;
}

// A belt round her hips, an open leather pouch round the barrel, a slim strap that holds it on the belt and one with a buckle round her thigh
// (Phex's picture), made by code. The straps bend with her: their points hang on her hip and her thigh bone
function makeHolster(pts, home, turn, legs, body, skeleton) {
  const belt = new THREE.Group(), holster = new THREE.Group(), straps = new THREE.Group(), K = GUN.size; belt.name = 'belt'; holster.name = 'holster'; straps.name = 'straps'; straps.matrixAutoUpdate = false; body.updateMatrix(); straps.matrix.copy(body.matrix);
  const mat = (color, roughness, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness, side: THREE.DoubleSide }), leather = mat(0x5f3019, 0.6), strapping = mat(0x542b18, 0.8), seam = mat(0x8a6038, 0.8), gold = mat(0xb98a3c, 0.35, 0.9), brass = mat(0xc9a878, 0.45, 0.7);
  const add = (to, g, m) => { g.computeVertexNormals(); const o = new THREE.Mesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; to.add(o); return o; };
  const skin = (rings, round = true) => { const w = rings[0].length, p = rings.flat(2), I = []; for (let i = 0; i + 1 < rings.length; i++) for (let j = 0; j < (round ? w : w - 1); j++) { const a = i * w + j, b = i * w + (j + 1) % w, c = a + w, d = b + w; I.push(a, b, c, b, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); return g; };
  // the pouch, in the gun's own measure: along the barrel (u: 0 at its mouth, which is lower at the back, so the guard is free, 1 at its end), round it
  const N = 32, END = 0.5, sq = (v) => Math.sign(v) * Math.abs(v) ** 0.72, ring = (u, r = 0, dy = 0) => Array.from({ length: N }, (_, j) => { const w = j / N * 2 * Math.PI, cx = sq(Math.cos(w)), cz = sq(Math.sin(w)), top = -0.1 + 0.075 * cz, y = top + (END - top) * u + dy, n = Math.min(1, u * 1.3), hx = 0.115 - 0.035 * u + r, z0 = -0.285 + 0.05 * u - r, z1 = 0.09 - 0.12 * n + r;
    return V(hx * cx, y, (z0 + z1) / 2 + (z1 - z0) / 2 * cz).sub(GUN.guard).multiplyScalar(K).applyQuaternion(turn).add(home).toArray(); });
  add(holster, skin([...[0, 0.08, 0.2, 0.35, 0.5, 0.65, 0.8, 0.92, 0.98].map((u) => ring(u)), ring(1, -0.012), ring(1.005, -0.05)]), leather);
  add(holster, skin([ring(0, -0.006), ring(0, 0.004, -0.005), ring(0, 0.007, 0.006), ring(0, 0.002, 0.016)]), seam); add(holster, skin([ring(0.93, 0.001), ring(0.94, 0.005), ring(0.955, 0.001)]), seam);
  // the belt: just outside her, at each angle
  const y0 = BELT, SIDE = 48, far = new Float32Array(SIDE).fill(0.3); for (let i = 0; i < pts.length; i += 3) if (Math.abs(pts[i + 1] - y0) < 0.13 && Math.abs(pts[i]) < 1.2) { const s = Math.round((Math.atan2(pts[i], pts[i + 2]) / (2 * Math.PI) + 1) * SIDE) % SIDE; far[s] = Math.max(far[s], Math.hypot(pts[i], pts[i + 2])); }
  const r = far.map((_, i) => Math.max(...[-1, 0, 1].map((k) => far[(i + k + SIDE) % SIDE])) + 0.03), band = (y, more) => Array.from(r, (l, i) => { const w = i / SIDE * 2 * Math.PI; return [Math.sin(w) * (l + more), y, Math.cos(w) * (l + more)]; });
  add(belt, skin([band(y0 - 0.11, 0), band(y0 - 0.1, 0.03), band(y0 + 0.1, 0.03), band(y0 + 0.11, 0)]), leather);
  const buckle = add(belt, new THREE.TorusGeometry(0.13, 0.025, 8, 4), gold); buckle.rotation.z = Math.PI / 4; buckle.position.set(0, y0, r[0] + 0.05);

  // a strap lies on her skin: the way out from a middle line at an angle (0 ahead, -90 to her right), as far as her skin goes there
  const out = (y, w, cx, cz) => { let l = 0; const dx = Math.sin(w * RAD), dz = Math.cos(w * RAD); for (let i = 0; i < pts.length; i += 3) { if (!legs[i / 3] || Math.abs(pts[i + 1] - y) > 0.09 || pts[i] > 0.04) continue; const x = pts[i] - cx, z = pts[i + 2] - cz, d = x * dx + z * dz; if (d > l && Math.abs(x * dz - z * dx) < 0.09) l = d; } return l; };
  const back = body.matrixWorld.clone().invert(), names = skeleton.bones.map((b) => b.name), HIPBONE = names.indexOf('Hip'), THIGH = names.indexOf('R_Thigh');
  const soft = (g, m, share) => { // on her bones: share(y) is how much of a point goes with the thigh
    const A = g.attributes.position, I = new Uint16Array(A.count * 4), W = new Float32Array(A.count * 4), v = V(); for (let i = 0; i < A.count; i++) { const k = share(A.getY(i)); I.set([HIPBONE, THIGH, 0, 0], i * 4); W.set([1 - k, k, 0, 0], i * 4); v.fromBufferAttribute(A, i).applyMatrix4(back); A.setXYZ(i, v.x, v.y, v.z); }
    g.setAttribute('skinIndex', new THREE.BufferAttribute(I, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); g.computeVertexNormals(); const o = new THREE.SkinnedMesh(g, m); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; straps.add(o); o.updateMatrixWorld(true); o.bind(skeleton, body.bindMatrix); return o; };
  // a strap along points { p, n: away from her, w: half as wide }, with a light seam on both edges; frame: a buckle on it
  const strap = (P, share, round = false) => { const at = P.map((o, i) => { const a = P[round ? (i + P.length - 1) % P.length : Math.max(0, i - 1)].p, b = P[round ? (i + 1) % P.length : Math.min(P.length - 1, i + 1)].p, t = b.clone().sub(a).normalize(); return { ...o, t, s: t.clone().cross(o.n).normalize() }; }), put = (o, across, off) => o.p.clone().addScaledVector(o.s, across).addScaledVector(o.n, off).toArray(), rows = (f) => { const R = at.map(f); return round ? [...R, R[0]] : R; };
    soft(skin(rows((o) => [put(o, -o.w, -0.02), put(o, -o.w, 0.02), put(o, 0, 0.03), put(o, o.w, 0.02), put(o, o.w, -0.02)]), false), strapping, share); for (const k of [-1, 1]) soft(skin(rows((o) => [put(o, k * o.w * 0.98, 0.015), put(o, k * (o.w * 0.98 - 0.008), 0.032), put(o, k * (o.w * 0.98 - 0.018), 0.026)]), false), seam, share);
    return (i, long, wide, thick = 0.016) => { const o = at[i], g = new THREE.TorusGeometry(Math.SQRT1_2, thick / wide, 6, 4); g.rotateZ(Math.PI / 4); g.scale(wide, long, wide); g.applyMatrix4(new THREE.Matrix4().makeBasis(o.s, o.t, o.n).setPosition(o.p.clone().addScaledVector(o.n, 0.055))); soft(g, brass, share); }; };
  // from the belt down to the front of the pouch's mouth
  const mouth = V(0.05, -0.12, -0.2).sub(GUN.guard).multiplyScalar(K).applyQuaternion(turn).add(home), W0 = -50, top = y0 + 0.13, n0 = 15;
  const belted = (w) => r[Math.round((w / 360 + 1) * SIDE) % SIDE] + 0.05, start = V(Math.sin(W0 * RAD), 0, Math.cos(W0 * RAD)).multiplyScalar(belted(W0));
  const down = Array.from({ length: n0 }, (_, i) => { const y = top + (mouth.y - 0.12 - top) * i / (n0 - 1), k = Math.max(0, Math.min(1, (y0 - 0.12 - y) / (y0 - 0.12 - mouth.y))), p = V(start.x + (mouth.x - start.x) * k, y, start.z + (mouth.z - start.z) * k), w = Math.atan2(p.x, p.z) / RAD, n = V(Math.sin(w * RAD), 0, Math.cos(w * RAD)), l = Math.max(Math.hypot(p.x, p.z), k < 0.95 ? out(y, w, 0, 0) + 0.03 : 0); return { p: V(n.x * l, y, n.z * l), n, w: 0.075 }; }); // straight, and round her hip where that is in the way; its end is sewn to the pouch
  for (let k = 0; k < 4; k++) for (let i = 4; i + 1 < n0; i++) { const a = down[i - 1].p, b = down[i + 1].p, o = down[i].p, m = a.clone().add(b).multiplyScalar(0.5); if (m.x ** 2 + m.z ** 2 > o.x ** 2 + o.z ** 2) { o.x = m.x; o.z = m.z; } } // pulled tight over the dents
  const hang = (y) => ease((y0 - 0.15 - y) / (y0 - 0.15 - mouth.y)), clasp = strap(down, hang); clasp(3, 0.07, 0.15, 0.018); clasp(7, 0.08, 0.15, 0.014);
  // round her thigh, a little lower in front
  const yT = -0.86; let cx = 0, cz = 0, n = 0; for (let i = 0; i < pts.length; i += 3) if (legs[i / 3] && pts[i] < 0 && Math.abs(pts[i + 1] - yT) < 0.1) { cx += pts[i]; cz += pts[i + 2]; n++; } cx /= n; cz /= n;
  const turns = Array.from({ length: 40 }, (_, i) => { const w = i * 9, y = yT - 0.06 * Math.cos(w * RAD), nn = V(Math.sin(w * RAD), 0, Math.cos(w * RAD)); return { l: out(y, w, cx, cz), y, n: nn }; }), round = turns.map((o, i) => { const l = Math.max(...[-1, 0, 1].map((k) => turns[(i + k + 40) % 40].l)) + 0.03; return { p: V(cx + o.n.x * l, o.y, cz + o.n.z * l), n: o.n, w: 0.095 }; });
  strap(round, () => 1, true)(39, 0.16, 0.19, 0.02);
  return { belt, holster, straps };
}
