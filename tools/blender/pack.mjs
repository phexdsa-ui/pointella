// A model from Blender made small (docs/blender.md): packed points, WebP pictures.
//   PW_MODULES=<folder>/node_modules node tools/blender/pack.mjs <in.glb> <out.glb> [picture px, 2048]
//   … pack.mjs --lines <in.glb> <out.glb>     only its shape, for the highlights
//   … pack.mjs --statue <triangles> <in.glb> <out.glb>     only its shape, one unit high, standing on 0, thinned: a statue that takes its gold or plaster from the page
// The folder needs @gltf-transform/core, /extensions, /functions, meshoptimizer and sharp (as for tools/model-kit/finish.mjs).
import { createRequire } from 'node:module';
import { statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const NM = process.env.PW_MODULES, args = process.argv.slice(2), STATUE = args[0] === '--statue' ? +args.splice(0, 2)[1] : 0, LINES = STATUE || args[0] === '--lines'; if (LINES && !STATUE) args.shift();
const [IN, OUT, PX = 2048] = args;
if (!NM || !OUT) { console.error('Usage: PW_MODULES=<folder>/node_modules node tools/blender/pack.mjs [--lines] <in.glb> <out.glb> [px]'); process.exit(2); }
const need = createRequire(join(NM, 'x.js')), load = (n) => import(pathToFileURL(need.resolve(n)).href);
const [{ NodeIO }, { ALL_EXTENSIONS }, { textureCompress, weld, prune, meshopt, simplify, flatten, join: joined, getBounds, transformMesh, dequantize }, { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier }] = await Promise.all(['@gltf-transform/core', '@gltf-transform/extensions', '@gltf-transform/functions', 'meshoptimizer'].map(load));
await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }), d = await io.read(IN);
if (LINES) {
  for (const m of d.getRoot().listMaterials()) m.dispose();
  for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) p.setAttribute('TEXCOORD_0', null);
}
if (STATUE) {
  await MeshoptSimplifier.ready; await d.transform(dequantize(), flatten(), joined()); for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) for (const a of ['NORMAL', 'TANGENT']) p.setAttribute(a, null); await d.transform(weld()); // no seams: worked out anew below
  const m = d.getRoot().listMeshes(), n = m.flatMap((x) => x.listPrimitives()).reduce((a, p) => a + p.getIndices().getCount() / 3, 0), { min, max } = getBounds(d.getRoot().listScenes()[0]), k = 1 / (max[1] - min[1]);
  for (const o of d.getRoot().listNodes()) if (o.getMesh()) { const w = o.getWorldMatrix(); transformMesh(o.getMesh(), [k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, -(min[0] + max[0]) / 2 * k, -min[1] * k, -(min[2] + max[2]) / 2 * k, 1].reduce((a, _, i, B) => { const c = i >> 2, r = i & 3; a[i] = B[r] * w[c * 4] + B[4 + r] * w[c * 4 + 1] + B[8 + r] * w[c * 4 + 2] + B[12 + r] * w[c * 4 + 3]; return a; }, Array(16).fill(0))); o.setMatrix([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
  await d.transform(simplify({ simplifier: MeshoptSimplifier, ratio: STATUE / n, error: 0.05 }));
  for (const x of m) for (const p of x.listPrimitives()) { const P = p.getAttribute('POSITION').getArray(), I = p.getIndices().getArray(), N = new Float32Array(P.length); for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], u = [0, 1, 2].map((j) => P[b + j] - P[a + j]), v = [0, 1, 2].map((j) => P[c + j] - P[a + j]), q = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; for (const o of [a, b, c]) for (let j = 0; j < 3; j++) N[o + j] += q[j]; } for (let i = 0; i < N.length; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; for (let j = 0; j < 3; j++) N[i + j] /= l; } p.setAttribute('NORMAL', d.createAccessor().setType('VEC3').setArray(N).setBuffer(d.getRoot().listBuffers()[0])); }
}
await d.transform(weld(), prune(), ...(LINES ? [] : [textureCompress({ encoder: need('sharp'), targetFormat: 'webp', quality: 88, resize: [+PX, +PX] })]), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(OUT, d); console.log(OUT, (statSync(OUT).size / 1e6).toFixed(1), 'MB');
