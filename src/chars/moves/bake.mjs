// Makes clips.js, the shared moves (docs/characters.md, "Shared moves"), from free motion clips.
//
//   node src/chars/moves/bake.mjs --three <node_modules/three> --src <folder>
//
// <folder> holds the source files, which stay out of the repo:
//   GLB/*.glb and KinemIQ_Mannequin.glb   unzipped KinemIQ_Free_Animations_CC0_GLB.zip, from
//       https://huggingface.co/datasets/Kinemiq/free-game-animations (Quaternius's Universal Animation Library, CC0)
//   135_07-mawashigeri.glb, 13_17-boxing.glb   the skeleton/ files of those clips, from
//       https://huggingface.co/datasets/codepawl/cmu-mocap-glb (CMU Graphics Lab Motion Capture Database)
// Credits: THIRD_PARTY_NOTICES.md.
//
// A clip keeps, 30 times a second, how far each bone is turned from one common pose (upright, arms
// straight out to the sides, legs straight down, facing +z), in world axes, so it fits any skeleton
// whose own rest pose is known (play.js), and where the hips are, in leg lengths.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const arg = (k) => { const i = process.argv.indexOf(`--${k}`); if (i < 0) throw new Error(`--${k} is missing (see the top of this file)`); return process.argv[i + 1]; };
const THREE = await import(pathToFileURL(join(arg('three'), 'build/three.module.js')));
const SRC = arg('src'), FPS = 30;
const { BONES } = await import('./bones.js');

// our bone -> the source's, for the two kinds of source
const LIB = { Hip: 'pelvis', Waist: 'spine_01', Spine01: 'spine_02', Spine02: 'spine_03', NeckTwist01: 'neck_01', Head: 'Head' };
const CMU = { Hip: 'root', Waist: 'lowerback', Spine01: 'upperback', Spine02: 'thorax', NeckTwist01: 'lowerneck', Head: 'head' };
for (const [S, s] of [['L', 'l'], ['R', 'r']]) {
  Object.assign(LIB, { [`${S}_Clavicle`]: `clavicle_${s}`, [`${S}_Upperarm`]: `upperarm_${s}`, [`${S}_Forearm`]: `lowerarm_${s}`, [`${S}_Hand`]: `hand_${s}`, [`${S}_Thigh`]: `thigh_${s}`, [`${S}_Calf`]: `calf_${s}`, [`${S}_Foot`]: `foot_${s}`, [`${S}_ToeBase`]: `ball_${s}` });
  Object.assign(CMU, { [`${S}_Clavicle`]: `${s}clavicle`, [`${S}_Upperarm`]: `${s}humerus`, [`${S}_Forearm`]: `${s}radius`, [`${S}_Hand`]: `${s}hand`, [`${S}_Thigh`]: `${s}femur`, [`${S}_Calf`]: `${s}tibia`, [`${S}_Foot`]: `${s}foot`, [`${S}_ToeBase`]: `${s}toes` });
}
const L = (f) => ({ file: `GLB/${f}.glb`, map: LIB, rest: 'KinemIQ_Mannequin.glb', still: true });
const C = (f, from, to) => ({ file: `${f}.glb`, map: CMU, from, to });
// still: the source keeps the hips over one spot; the ground is put back under the feet (walkOut)
// back:  played forwards, then backwards (a kick that goes back where it came from)
// loop:  goes round
// hit:   [the second it lands (after its start), the bone that lands]
const CLIPS = {
  idle: { ...L('Idle_relaxed'), loop: true },
  walk: { ...L('Walk_forwards'), loop: true },
  guard: { ...L('Punch_jab_left_2'), to: 0.001 },
  jab: { ...L('Punch_jab_left_2'), hit: [0.22, 'L_Hand'] },
  cross: { ...L('Punch_cross_right_2'), hit: [0.3, 'R_Hand'] },
  hook: { ...L('Punch_hook_right_2'), hit: [0.24, 'R_Hand'] },
  kick: { ...C('135_07-mawashigeri', 5.85, 6.43), back: true, hit: [0.55, 'R_Foot'] },
  block: { ...C('13_17-boxing', 7.3, 7.55), back: true, loop: true },
  hitHead: L('Hit_to_the_head'),
  hitBody: L('Hit_to_the_chest'),
  fly: L('Hit_knockback'),
  fall: L('Death_fall_backwards'),
  getUp: L('Move_get_up_from_the_ground'),
};

// ---- reading a GLB: its nodes as three.js objects, its one animation, its joints' rest
const KIND = { 5120: Int8Array, 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5126: Float32Array }, SIZE = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
function open(file) {
  const b = readFileSync(join(SRC, file)), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n);
  const read = (i) => {
    const a = j.accessors[i], v = j.bufferViews[a.bufferView], T = KIND[a.componentType], at = bin.byteOffset + (v.byteOffset ?? 0) + (a.byteOffset ?? 0), len = a.count * SIZE[a.type];
    const r = new T(bin.buffer.slice(at, at + len * T.BYTES_PER_ELEMENT));
    return a.normalized ? Float32Array.from(r, (x) => x / { 5120: 127, 5121: 255, 5122: 32767, 5123: 65535 }[a.componentType]) : r;
  };
  const N = j.nodes.map((d) => {
    const o = new THREE.Object3D(); o.name = d.name ?? '';
    if (d.matrix) new THREE.Matrix4().fromArray(d.matrix).decompose(o.position, o.quaternion, o.scale);
    if (d.translation) o.position.fromArray(d.translation); if (d.rotation) o.quaternion.fromArray(d.rotation); if (d.scale) o.scale.fromArray(d.scale);
    return o;
  });
  j.nodes.forEach((d, i) => (d.children ?? []).forEach((c) => N[i].add(N[c])));
  const root = new THREE.Group(); for (const o of N) if (!o.parent) root.add(o); root.updateMatrixWorld(true);
  const by = Object.fromEntries(N.map((o) => [o.name, o]));
  const tracks = (j.animations?.[0]?.channels ?? []).map((c) => { const s = j.animations[0].samplers[c.sampler]; return { o: N[c.target.node], path: c.target.path, t: read(s.input), v: read(s.output) }; });
  const secs = Math.max(0, ...tracks.map((c) => c.t.at(-1))), qa = new THREE.Quaternion(), qb = new THREE.Quaternion();
  const pose = (t) => {
    for (const c of tracks) {
      let i = 0; while (i < c.t.length - 2 && c.t[i + 1] <= t) i++;
      const m = Math.min(i + 1, c.t.length - 1), k = m === i ? 0 : Math.max(0, Math.min(1, (t - c.t[i]) / (c.t[m] - c.t[i])));
      if (c.path === 'rotation') c.o.quaternion.copy(qa.fromArray(c.v, i * 4)).slerp(qb.fromArray(c.v, m * 4), k);
      else (c.path === 'translation' ? c.o.position : c.o.scale).set(...[0, 1, 2].map((a) => c.v[i * 3 + a] * (1 - k) + c.v[m * 3 + a] * k));
    }
    root.updateMatrixWorld(true);
  };
  // each joint's rest place and turn: from the skin's bind matrices, else the nodes as saved
  const rest = {}, set = (name, m) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(); m.decompose(p, q, new THREE.Vector3()); rest[name] = { p, q }; };
  for (const o of N) set(o.name, o.matrixWorld);
  const skin = j.skins?.[0]; if (skin) { const m = read(skin.inverseBindMatrices); skin.joints.forEach((x, i) => set(N[x].name, new THREE.Matrix4().fromArray(m, i * 16).invert())); }
  return { by, secs, pose, rest };
}

const CHILD = { Upperarm: 'Forearm', Forearm: 'Hand', Thigh: 'Calf', Calf: 'Foot' };
function bake(c) {
  const S = open(c.file), rest = c.rest ? open(c.rest).rest : S.rest, name = c.map;
  // from the common pose to the source's rest: its limbs point a little another way there
  const lead = {};
  for (const b of BONES) {
    const [side, part] = b.split('_'), to = part && CHILD[part]; lead[b] = new THREE.Quaternion();
    if (to) lead[b].setFromUnitVectors(/arm/.test(part) ? new THREE.Vector3(side === 'L' ? 1 : -1, 0, 0) : new THREE.Vector3(0, -1, 0), rest[name[`${side}_${to}`]].p.clone().sub(rest[name[b]].p).normalize());
    if (part === 'Hand') lead[b].copy(lead[`${side}_Forearm`]);
  }
  const leg = rest[name.L_Thigh].p.distanceTo(rest[name.L_Calf].p) + rest[name.L_Calf].p.distanceTo(rest[name.L_Foot].p);
  const from = c.from ?? 0, to = Math.min(c.to ?? S.secs, S.secs), n = Math.max(1, Math.round((to - from) * FPS) + 1);
  const at = (b) => S.by[name[b]].getWorldPosition(new THREE.Vector3());
  const F = [];
  for (let i = 0; i < n; i++) {
    S.pose(n === 1 ? from : from + (to - from) * i / (n - 1));
    const q = BONES.map((b) => S.by[name[b]].getWorldQuaternion(new THREE.Quaternion()).multiply(rest[name[b]].q.clone().invert()).multiply(lead[b]));
    F.push({ q, hip: at('L_Thigh').add(at('R_Thigh')).multiplyScalar(0.5), feet: ['L', 'R'].map((s) => ({ ankle: at(`${s}_Foot`), toe: at(`${s}_ToeBase`) })) });
  }
  const sole = Math.min(...F.flatMap((f) => f.feet.map((x) => x.ankle.y))); // an ankle standing on the ground
  const low = Math.min(...F.flatMap((f) => f.feet.map((x) => x.toe.y)));
  if (c.still) walkOut(F, sole, low);
  const [x0, z0] = [F[0].hip.x, F[0].hip.z];
  const lows = F.map((f) => Math.min(...f.feet.map((x) => Math.min(x.ankle.y - sole, x.toe.y - low))) / leg); // how high the lower foot is
  const hip = F.map((f) => [(f.hip.x - x0) / leg, (f.hip.y - sole) / leg, (f.hip.z - z0) / leg]);
  // a loop's last frame is its first again: what it moves in a round is `stride`
  const out = { n, secs: +(to - from).toFixed(4), loop: !!c.loop, back: !!c.back };
  if (c.hit) { out.hit = c.hit[0]; out.limb = c.hit[1]; }
  if (c.loop && !c.back) out.stride = +hip[n - 1][2].toFixed(4);
  const Q = new Int16Array(n * BONES.length * 4), H = new Float32Array(n * 4); let last = null;
  F.forEach((f, i) => { f.q.forEach((q, b) => { if (last && q.dot(last[b]) < 0) q.set(-q.x, -q.y, -q.z, -q.w); [q.x, q.y, q.z, q.w].forEach((v, k) => { Q[(i * BONES.length + b) * 4 + k] = Math.round(v * 32767); }); }); last = f.q; H.set([...hip[i], lows[i]], i * 4); });
  return { ...out, q: Buffer.from(Q.buffer).toString('base64'), hip: Buffer.from(H.buffer).toString('base64') };
}

// A source that keeps its hips over one spot slides its feet; here the ground is still: the hips
// move against the foot that stands (the lower one; both when both stand).
function walkOut(F, sole, low) {
  let x = 0, z = 0; const down = (f) => Math.max(0, 1 - Math.min(f.ankle.y - sole, f.toe.y - low) / 0.03);
  for (let i = 1; i < F.length; i++) {
    let w = 0, dx = 0, dz = 0;
    for (const s of [0, 1]) {
      const a = F[i - 1].feet[s], b = F[i].feet[s], k = Math.min(down(a), down(b)) + 1e-9, p = a.ankle.y - sole < a.toe.y - low ? 'ankle' : 'toe';
      w += k; dx += k * (b[p].x - a[p].x); dz += k * (b[p].z - a[p].z);
    }
    if (w > 0.05) { x -= dx / w; z -= dz / w; }
    F[i].shift = [x, z];
  }
  for (const f of F) if (f.shift) { f.hip.x += f.shift[0]; f.hip.z += f.shift[1]; }
}

const made = {};
for (const [k, c] of Object.entries(CLIPS)) { made[k] = bake(c); const { n, secs, stride, hit } = made[k]; console.log(k, { n, secs, stride, hit }); }
const text = `// The shared moves, made by bake.mjs from free motion clips (credits: THIRD_PARTY_NOTICES.md). Do not edit:\n// change bake.mjs and run it again. Read by play.js.\nexport const FPS = ${FPS};\nexport const CLIPS = {\n${Object.entries(made).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n')}\n};\n`;
writeFileSync(fileURLToPath(new URL('clips.js', import.meta.url)), text);
console.log(`clips.js: ${(text.length / 1024).toFixed(0)} KB`);
