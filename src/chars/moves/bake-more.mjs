// Makes more.js and more.bin, the moves from Hyper3D Rodin (docs/characters.md, "More moves").
// Not under this repository's MIT licence: see NOTICE.md.
//
//   node src/chars/moves/bake-more.mjs --three <node_modules/three> --rig <rigged.glb> --clips <clips.json>
//
// <rigged.glb>  the character the moves were exported on, its bones already named as ours; only its nodes are read
// <clips.json>  its animations: [{ name: 'human_000052', tracks: [{ bone, path: 'rotation' | 'translation', t, v }] }]
// Both stay out of the repo. The form of a move is the one of clips.js (bake.mjs).
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const arg = (k) => { const i = process.argv.indexOf(`--${k}`); if (i < 0) throw new Error(`--${k} is missing (see the top of this file)`); return process.argv[i + 1]; };
const THREE = await import(pathToFileURL(join(arg('three'), 'build/three.module.js')));
const { BONES } = await import('./bones.js');

// group -> [the clip's number, its key, the word on the page]
const PICK = {
  stand: [[93, 'calm', 'Calm'], [91, 'breathe', 'Breathe'], [92, 'lookout', 'Lookout'], [25, 'happy', 'Happy'], [50, 'sad', 'Sad'], [12, 'drunk', 'Drunk'], [13, 'grumpy', 'Grumpy'], [40, 'ready', 'Ready'], [71, 'scratch', 'Scratch'],
    [52, 'salute', 'Salute'], [41, 'point', 'Point'], [63, 'taunt', 'Taunt'], [55, 'sing', 'Sing'], [56, 'sit', 'Sit'], [85, 'sitLong', 'Sit back'], [80, 'sitFoot', 'Shake foot']],
  walk: [[89, 'stroll', 'Stroll'], [88, 'elegant', 'Elegant'], [86, 'tiptoe', 'Tiptoe'], [73, 'sneak', 'Sneak'], [53, 'creepy', 'Creepy'], [69, 'limp', 'Limp'], [82, 'stagger', 'Stagger'], [87, 'sway', 'Sway'], [72, 'stumble', 'Stumble'],
    [29, 'jog', 'Jog'], [67, 'sprint', 'Sprint'], [45, 'lookBack', 'Look back'], [44, 'runBack', 'Run back'], [77, 'sideways', 'Sideways'], [78, 'turnRun', 'Turn'], [28, 'hurtRun', 'Hurt run'], [24, 'goofy', 'Goofy'], [46, 'armsBack', 'Arms back'], [49, 'carry', 'Carry'], [6, 'crawlBack', 'Crawl back'], [36, 'crawl', 'Crawl'], [70, 'drag', 'Drag']],
  dance: [[37, 'moonwalk', 'Moonwalk'], [9, 'maraschino', 'Maraschino'], [27, 'hipHop', 'Hip hop'], [75, 'hipHop2', 'Hip hop 2'], [58, 'snake', 'Snake'], [51, 'salsa', 'Salsa'], [79, 'salsa2', 'Salsa 2'], [62, 'swingDance', 'Swing'], [66, 'twist', 'Twist'], [39, 'soulSpin', 'Soul spin'], [10, 'twerk', 'Twerk'], [17, 'flare', 'Flare']],
  fight: [[4, 'boxing', 'Boxing'], [32, 'kicks', 'Kicks'], [76, 'highKick', 'High kick'], [59, 'melee', 'Melee kick'], [18, 'flyingKick', 'Flying kick'], [84, 'martelo', 'Martelo'], [35, 'legSweep', 'Leg sweep'], [38, 'jumpAttack', 'Jump attack'], [5, 'takedown', 'Takedown'],
    [26, 'headHit', 'Head hit'], [3, 'bellyHit', 'Belly hit'], [33, 'sideHit', 'Side hit'], [43, 'uppercut', 'Uppercut']],
  fall: [[34, 'kipUp', 'Kip up'], [54, 'shoulderFall', 'Shoulder'], [14, 'collapse', 'Collapse'], [74, 'collapse2', 'Forward'], [81, 'backFall', 'Backward'], [11, 'sideFall', 'From right'], [60, 'sideFall2', 'From left'], [68, 'kneel', 'Slump']],
  sport: [[31, 'jump', 'Jump'], [2, 'bigJump', 'Big jump'], [19, 'hop', 'Hop'], [30, 'joy', 'Joy'], [47, 'runJump', 'Run jump'], [48, 'slide', 'Slide'], [42, 'rollRun', 'Roll'], [7, 'jacks', 'Cross jumps'], [57, 'sitUps', 'Sit ups'], [0, 'stretch', 'Stretch'], [61, 'swim', 'Swim'],
    [1, 'batter', 'Batter'], [23, 'golf', 'Golf'], [16, 'fishing', 'Fishing'], [20, 'frisbee', 'Frisbee'], [64, 'toss', 'Toss'], [65, 'pitch', 'Pitch'], [21, 'goalie', 'Goalie'], [22, 'overhand', 'Overhand']],
};

const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
const glb = readFileSync(arg('rig')), J = JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)));
const nodes = J.nodes.map((d) => { const o = new THREE.Object3D(); o.name = d.name ?? ''; if (d.translation) o.position.fromArray(d.translation); if (d.rotation) o.quaternion.fromArray(d.rotation); if (d.scale) o.scale.fromArray(d.scale); return o; });
J.nodes.forEach((d, i) => (d.children ?? []).forEach((c) => nodes[i].add(nodes[c])));
const root = new THREE.Group(); for (const o of nodes) if (!o.parent) root.add(o); root.updateMatrixWorld(true);
const by = Object.fromEntries(nodes.map((o) => [o.name, o]));
for (const b of BONES) if (!by[b]) throw new Error(`the rig has no bone ${b}`);
const rest = Object.fromEntries(BONES.map((b) => [b, { p: by[b].getWorldPosition(V()), q: by[b].getWorldQuaternion(Q()).invert() }]));

const CHILD = { Upperarm: 'Forearm', Forearm: 'Hand', Thigh: 'Calf', Calf: 'Foot' }, lead = {}; // from the common pose to this rest, as in bake.mjs
for (const b of BONES) {
  const [side, part] = b.split('_'), to = part && CHILD[part]; lead[b] = Q();
  if (to) lead[b].setFromUnitVectors(/arm/.test(part) ? new THREE.Vector3(side === 'L' ? 1 : -1, 0, 0) : new THREE.Vector3(0, -1, 0), rest[`${side}_${to}`].p.clone().sub(rest[b].p).normalize());
  if (part === 'Hand') lead[b].copy(lead[`${side}_Forearm`]);
}
const far = (a, b) => rest[a].p.distanceTo(rest[b].p), leg = far('L_Thigh', 'L_Calf') + far('L_Calf', 'L_Foot');
const sole = Math.min(rest.L_Foot.p.y, rest.R_Foot.p.y), low = Math.min(rest.L_ToeBase.p.y, rest.R_ToeBase.p.y);

const qa = Q(), qb = Q(), pos = (b) => by[b].getWorldPosition(V());
function pose(tracks, t) {
  for (const c of tracks) {
    const o = by[c.bone]; if (!o) continue;
    let i = 0; while (i < c.t.length - 2 && c.t[i + 1] <= t) i++;
    const m = Math.min(i + 1, c.t.length - 1), k = m === i ? 0 : Math.max(0, Math.min(1, (t - c.t[i]) / (c.t[m] - c.t[i])));
    if (c.path === 'rotation') o.quaternion.copy(qa.fromArray(c.v, i * 4)).slerp(qb.fromArray(c.v, m * 4), k);
    else if (c.path === 'translation') o.position.set(...[0, 1, 2].map((a) => c.v[i * 3 + a] * (1 - k) + c.v[m * 3 + a] * k));
  }
  root.updateMatrixWorld(true);
}

const clips = Object.fromEntries(JSON.parse(readFileSync(arg('clips'))).map((c) => [+c.name.slice(-3), c])), index = {}, parts = []; let at = 0;
for (const [group, list] of Object.entries(PICK)) for (const [no, key, title] of list) {
  const c = clips[no]; if (!c) throw new Error(`no clip ${no} (${key})`); if (index[key]) throw new Error(`two moves called ${key}`);
  const secs = Math.max(...c.tracks.map((t) => t.t.at(-1))), n = Math.round(secs * (secs > 3 ? 20 : 30)) + 1; // a long one is a calm one: fewer pictures a second do
  const q = new Int16Array(n * BONES.length * 4), H = new Float32Array(n * 4); let last = null;
  for (let i = 0; i < n; i++) {
    pose(c.tracks, secs * i / (n - 1));
    const now = BONES.map((b) => by[b].getWorldQuaternion(Q()).multiply(rest[b].q).multiply(lead[b]));
    now.forEach((x, b) => { if (last && x.dot(last[b]) < 0) x.set(-x.x, -x.y, -x.z, -x.w); [x.x, x.y, x.z, x.w].forEach((v, k) => { q[(i * BONES.length + b) * 4 + k] = Math.round(v * 32767); }); }); last = now;
    const h = pos('L_Thigh').add(pos('R_Thigh')).multiplyScalar(0.5), up = Math.min(...['L', 'R'].map((S) => Math.min(pos(`${S}_Foot`).y - sole, pos(`${S}_ToeBase`).y - low)));
    H.set([h.x / leg, (h.y - sole) / leg, h.z / leg, up / leg], i * 4);
  }
  const x0 = H[0], z0 = H[2]; for (let i = 0; i < n; i++) { H[i * 4] -= x0; H[i * 4 + 2] -= z0; }
  // it goes round when it ends as it began, but for the way it went
  const end = (n - 1) * BONES.length * 4, turn = Math.max(...BONES.map((_, b) => { let d = 0; for (let k = 0; k < 4; k++) d += q[b * 4 + k] * q[end + b * 4 + k]; return 2 * Math.acos(Math.min(1, Math.abs(d) / 32767 ** 2)) * 180 / Math.PI; }));
  const loop = turn < 8 && Math.abs(H[1] - H[(n - 1) * 4 + 1]) < 0.05;
  index[key] = { title, group, n, secs: +secs.toFixed(3), loop, stride: loop ? +H[(n - 1) * 4 + 2].toFixed(4) : 0, at };
  parts.push(Buffer.from(H.buffer), Buffer.from(q.buffer)); at += H.byteLength + q.byteLength;
}
const here = (f) => fileURLToPath(new URL(f, import.meta.url));
writeFileSync(here('more.bin'), Buffer.concat(parts));
writeFileSync(here('more.js'), `// The moves from Hyper3D Rodin, made by bake-more.mjs. Do not edit. Not under the MIT licence of this repository:\n// NOTICE.md; who wants to use them elsewhere asks Hyper3D. Their poses are in more.bin, read by load-more.js.\nexport const MORE = {\n${Object.entries(index).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n')}\n};\n`);
console.log(Object.keys(index).length, 'moves', (at / 1e6).toFixed(2), 'MB,', Object.entries(index).filter(([, v]) => !v.loop).map(([k]) => k).join(' '), 'do not go round');
