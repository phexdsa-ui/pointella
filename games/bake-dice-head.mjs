// Bakes the dice tower's head (games/dice-head.js) from the real Pointella face:
// the same dot sampler and face surface as the floater, at the neutral pose.
// Run: node games/bake-dice-head.mjs  (writes games/dice-head.js)
import { writeFileSync } from 'node:fs';
import { createSampler, neutralUV, LAYOUT } from '../src/face/regions.js';
import { SURFACE } from '../src/face/rig/surface.js';
import { createRng } from '../src/core/rng.js';
import { FEATURES, REGIONS } from '../src/face/regions/names.js';

const r3 = (a) => a.map((x) => Math.round(x * 1000));
const at = (u, v, lift = 0) => { const p = [0, 0, 0], n = [0, 0, 0]; SURFACE.neutral(p, u, v); SURFACE.normal(n, u, v); return p.map((x, i) => x + n[i] * lift); };

// dots: the front of the head only (the table hides the back)
const rng = createRng(20261214), sampler = createSampler(), d = { feature: 0, a: 0, b: 0, region: 0 };
const uv = [0, 0], p = [0, 0, 0], n = [0, 0, 0], dots = [];
for (let i = 0; dots.length < 4200 * 10 && i < 200000; i++) {
  sampler.spawn(rng, d);
  neutralUV(uv, d.feature, d.a, d.b);
  if (Math.abs(uv[0]) > 1) continue;
  SURFACE.neutral(p, uv[0], uv[1]);
  SURFACE.normal(n, uv[0], uv[1]);
  // kind: 0 skin, 1 feature line (brows, lids, nose, lips, jaw), 2 iris
  const f = FEATURES[d.feature], kind = f === 'skin' ? 0 : f.startsWith('iris') ? 2 : 1;
  dots.push(...r3([...p, ...n]), kind, d.region, ...r3(uv));
}
// a dark mask under the dots, so the table does not show through
const G = 24, grid = [];
for (let j = 0; j <= G; j++) for (let i = 0; i <= G; i++) grid.push(...r3(at(-1 + 2 * i / G, -1 + 2 * j / G, -0.01)));
const eye = LAYOUT.eye.center, mouth = LAYOUT.mouth.center;
writeFileSync(new URL('./dice-head.js', import.meta.url),
  '// Baked by games/bake-dice-head.mjs from the Pointella face (neutral). Do not edit.\n' +
  '// Thousandths of world units; +Y up, the face looks along +Z.\n' +
  '// HEAD_DOTS per dot: x, y, z, nx, ny, nz, kind (0 skin, 1 feature line, 2 iris), region (' + REGIONS.join(', ') + '), u, v.\n' +
  '// HEAD_GRID: ' + (G + 1) + 'x' + (G + 1) + ' points of the face surface (u, v from -1 to 1). HEAD_AT: eyes and mouth.\n' +
  'export const HEAD_AT = ' + JSON.stringify({ eyeL: r3(at(-eye[0], eye[1], 0.02)), eyeR: r3(at(eye[0], eye[1], 0.02)), mouth: r3(at(0, mouth[1], 0.02)), chin: r3(at(0, -1)) }) + ';\n' +
  'export const HEAD_GRID = ' + JSON.stringify(grid) + ';\n' +
  'export const HEAD_DOTS = ' + JSON.stringify(dots) + ';\n');
console.log('dots', dots.length / 10);
