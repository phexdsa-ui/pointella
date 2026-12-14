// Bakes the dice tower's head (games/dice-head.js) from the real Pointella face: the floater's dot sampler and
// face rig, in two poses: at rest, and the face's own Surprise expression with the jaw wide open (rolling).
// Run: node games/bake-dice-head.mjs  (writes games/dice-head.js)
import { writeFileSync } from 'node:fs';
import { createSampler, neutralUV } from '../src/face/regions.js';
import { createRig } from '../src/face/rig.js';
import { createRng } from '../src/core/rng.js';
import { FEATURES, FEATURE_ID } from '../src/face/regions/names.js';
import { PRESETS } from '../src/plugins/presets.js';

const N = 13000, GU = 64, GV = 60;
const REST = {};
// the Surprise preset, the jaw dropped all the way: the dice spill out
const OPEN = { ...PRESETS.surprise.params, jawOpen: 1, headPitch: 0 };

const rig = createRig(), SIZE = rig.recordSize;
const rng = createRng(20261214), sampler = createSampler(), d = { feature: 0, a: 0, b: 0, region: 0 };
const uv = [0, 0], feats = [], uvs = [];
const recs = [];
for (let i = 0; feats.length < N && i < 600000; i++) {
  sampler.spawn(rng, d);
  neutralUV(uv, d.feature, d.a, d.b);
  if (Math.abs(uv[0]) > 2) continue;
  recs.push([d.feature, d.a, d.b]);
  feats.push(d.feature); uvs.push(uv[0], uv[1]);
}
// the sculpture under the dots: the whole head surface, bound as skin so it follows the expression too
for (let j = 0; j <= GV; j++) for (let i = 0; i <= GU; i++) recs.push([FEATURE_ID.skin, -2 + 4 * i / GU, -1 + 2 * j / GV]);

const R = new Float32Array(recs.length * SIZE);
recs.forEach(([f, a, b], k) => rig.bind(R, k * SIZE, f, a, b));
const place = (params) => { rig.pose(params); const out = new Float32Array(recs.length * 3); rig.placeAll(out, R, recs.length); return out; };
const rest = place(REST), open = place(OPEN);
const NOR = rig.RECORD.NORMAL;

const q = (x) => Math.round(x * 1000);
const dots = [];
for (let k = 0; k < N; k++) {
  const f = FEATURES[feats[k]];
  // kind: 0 skin, 1 feature line (brows, lids, nose, jaw), 2 iris, 3 lips
  const kind = f === 'skin' ? 0 : f.startsWith('iris') ? 2 : f.includes('Lip') ? 3 : 1;
  const o = k * SIZE + NOR;
  dots.push(q(rest[k * 3]), q(rest[k * 3 + 1]), q(rest[k * 3 + 2]), q(open[k * 3]), q(open[k * 3 + 1]), q(open[k * 3 + 2]),
    q(R[o]), q(R[o + 1]), q(R[o + 2]), kind, q(uvs[k * 2]), q(uvs[k * 2 + 1]));
}
// the mask sits a little inside the dots
const grid = [];
for (let k = N; k < recs.length; k++) {
  const o = k * SIZE + NOR, s = -0.03;
  grid.push(q(rest[k * 3] + R[o] * s), q(rest[k * 3 + 1] + R[o + 1] * s), q(rest[k * 3 + 2] + R[o + 2] * s),
    q(open[k * 3] + R[o] * s), q(open[k * 3 + 1] + R[o + 1] * s), q(open[k * 3 + 2] + R[o + 2] * s));
}
// eyes (iris centres) and the mouth (between the lip seams), at rest and open
const mean = (pos, test) => { const s = [0, 0, 0]; let n = 0; for (let k = 0; k < N; k++) if (test(k)) { s[0] += pos[k * 3]; s[1] += pos[k * 3 + 1]; s[2] += pos[k * 3 + 2]; n++; } return s.map((x) => q(x / n)); };
const is = (name) => (k) => FEATURES[feats[k]] === name;
const seam = (k) => FEATURES[feats[k]].endsWith('LipSeam') && Math.abs(uvs[k * 2]) < 0.06;
const AT = {
  eyeL: mean(rest, is('irisL')), eyeR: mean(rest, is('irisR')), eyeLOpen: mean(open, is('irisL')), eyeROpen: mean(open, is('irisR')),
  mouth: mean(open, seam), upper: mean(open, (k) => FEATURES[feats[k]] === 'upperLipSeam' && Math.abs(uvs[k * 2]) < 0.06),
  lower: mean(open, (k) => FEATURES[feats[k]] === 'lowerLipSeam' && Math.abs(uvs[k * 2]) < 0.06),
  grid: [GU, GV], vm: -580, mw: 230,
};
const b64 = (a) => Buffer.from(Int16Array.from(a).buffer).toString('base64');
const dec = (name, a) => `export const ${name} = new Int16Array(Uint8Array.from(atob("${b64(a)}"), (c) => c.charCodeAt(0)).buffer);\n`;
writeFileSync(new URL('./dice-head.js', import.meta.url),
  '// Baked by games/bake-dice-head.mjs from the Pointella face rig: at rest and in its Surprise expression. Do not edit.\n' +
  '// Thousandths of world units; +Y up, the face looks along +Z.\n' +
  '// HEAD_DOTS (12 per dot): rest x, y, z, open x, y, z, normal x, y, z, kind (0 skin, 1 feature line, 2 iris, 3 lips), u, v.\n' +
  '// HEAD_GRID (6 per point, (GU+1)x(GV+1), u -2..2 round the head, v -1 neck..1 crown): rest x, y, z, open x, y, z.\n' +
  'export const HEAD_AT = ' + JSON.stringify(AT) + ';\n' + dec('HEAD_GRID', grid) + dec('HEAD_DOTS', dots));
console.log('dots', N, JSON.stringify(AT));
