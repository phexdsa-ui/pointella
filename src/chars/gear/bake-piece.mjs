// Makes a gear piece ready to wear from a generated model (docs/gear.md, "Making a piece"):
//   node src/chars/gear/bake-piece.mjs --modules <node_modules> in.glb src/chars/gear/models/<id>.glb '{"flipZ":1}'
// The model comes tilted as its picture's camera saw it. This finds its flattest side and its way up, turns
// it upright with that side to +z (the side on the body), centres it, makes it 1 wide, keeps only the colour,
// and shrinks and compresses it. Options: up 'max' (a box: its other walls) or 'min' (round tanks: along
// them), flipZ / flipY (the other way round), cut (drops what sticks out of the flat side beyond this share of
// the width), gain (brightness), faces, tex, err (how far shrinking may move the surface, 0.004); turn [yaw, pitch, roll] in degrees instead of the finding (a thing with no
// flat side: turned about y, then x, then z, its front to +z), unit 'y' (1 tall, not 1 wide: what a hand holds),
// keepX, keepZ [from, to] (only this part of the width, of the depth, after the turn). Look at the result from all sides: the flips are found by eye.
// <node_modules>, outside the repo: npm i @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp
import { createRequire } from 'node:module';
import { join as path } from 'node:path';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';

const args = process.argv.slice(2), m = args.indexOf('--modules'), NM = args.splice(m, 2)[1];
if (m < 0 || args.length < 2) { console.error("usage: node src/chars/gear/bake-piece.mjs --modules <node_modules> in.glb out.glb '{...}'"); process.exit(1); }
const load = async (name) => { const x = await import(pathToFileURL(createRequire(path(NM, 'x.js')).resolve(name))); return x.default && name === 'sharp' ? x.default : x; };
const { NodeIO } = await load('@gltf-transform/core'), { ALL_EXTENSIONS } = await load('@gltf-transform/extensions');
const { prune, dedup, weld, simplify, meshopt, flatten, join } = await load('@gltf-transform/functions');
const { MeshoptEncoder, MeshoptDecoder, MeshoptSimplifier } = await load('meshoptimizer'), sharp = await load('sharp');
const [inp, out, opt = '{}'] = args, o = { up: 'max', flipZ: 0, flipY: 0, gain: 1.6, faces: 20000, tex: 1024, ...JSON.parse(opt) };
await MeshoptEncoder.ready; await MeshoptSimplifier.ready; await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const d = await io.read(inp); await d.transform(flatten(), join());
const prims = d.getRoot().listMeshes().flatMap((m) => m.listPrimitives());
const node = d.getRoot().listNodes().find((n) => n.getMesh()), M = node.getWorldMatrix(); node.setMatrix([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]); for (const p of d.getRoot().listNodes()) if (p !== node) p.setMatrix([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
const T = (v, w) => [0, 1, 2].map((i) => M[i] * v[0] + M[4 + i] * v[1] + M[8 + i] * v[2] + (w ? M[12 + i] : 0));
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const N = []; for (const p of prims) { const P = p.getAttribute('POSITION'), I = p.getIndices(), a = [], b = [], c = []; for (let i = 0; i < I.getCount(); i += 3) { P.getElement(I.getScalar(i), a); P.getElement(I.getScalar(i + 1), b); P.getElement(I.getScalar(i + 2), c); const n = cross(T(b.map((x, k) => x - a[k])), T(c.map((x, k) => x - a[k]))), l = Math.hypot(...n); if (l) N.push([...n.map((x) => x / l), l]); } }
const flat = (u, pw = 40) => N.reduce((s, n) => s + n[3] * Math.abs(dot(n, u)) ** pw, 0);
let best = null; for (let i = 0; i < 1500; i++) { const y = 1 - (i + 0.5) / 1500, r = Math.sqrt(1 - y * y), a = i * 2.39996, u = [Math.cos(a) * r, y, Math.sin(a) * r], f = flat(u); if (!best || f > best.f) best = { f, u }; }
for (let s = 0.04; s > 0.001; s *= 0.7) for (let k = 0; k < 12; k++) { const u = norm(best.u.map((x) => x + (Math.random() - 0.5) * 2 * s)), f = flat(u, 80); if (!best.g || f > best.g) { best.g = f; best.u = u; } }
let z = best.u;
// the way up: in the plane of that face, the direction the model's walls run along
const e1 = norm(cross(z, Math.abs(z[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), e2 = cross(z, e1); let up = null;
for (let i = 0; i < 720; i++) { const a = i / 720 * Math.PI, u = e1.map((x, k) => x * Math.cos(a) + e2[k] * Math.sin(a)), f = o.up === 'max' ? flat(u, 60) : -N.reduce((s, n) => s + n[3] * dot(n, u) ** 2, 0), near = Math.abs(u[1]); if (near > 0.6 && (!up || f > up.f)) up = { f, u }; }
let y = up?.u ?? [0, 1, 0]; if (y[1] < 0) y = y.map((v) => -v); if (o.flipY) y = y.map((v) => -v); if ((z[2] < 0) !== !!o.flipZ) z = z.map((v) => -v);
if (o.turn) { // the rows of Rz * Rx * Ry: the model's own axes that become x, y and z
  const [a, b, c] = o.turn.map((v) => v * Math.PI / 180), [ca, sa, cb, sb, cc, sc] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(c), Math.sin(c)];
  y = [sc * ca + cc * sb * sa, cc * cb, sc * sa - cc * sb * ca]; z = [-cb * sa, sb, cb * ca];
}
const x = cross(y, z);
console.log('z', z.map((v) => v.toFixed(2)), 'up', y.map((v) => v.toFixed(2)));
const lo = [9e9, 9e9, 9e9], hi = [-9e9, -9e9, -9e9];
for (const p of prims) { for (const s of ['POSITION', 'NORMAL']) { const A = p.getAttribute(s); if (!A) continue; const v = []; for (let i = 0; i < A.getCount(); i++) { A.getElement(i, v); const q = T(v, s === 'POSITION'), r = [dot(q, x), dot(q, y), dot(q, z)]; const w = s === 'NORMAL' ? norm(r) : r; A.setElement(i, w); if (s === 'POSITION') w.forEach((c, k) => { lo[k] = Math.min(lo[k], c); hi[k] = Math.max(hi[k], c); }); } } p.setAttribute('TANGENT', null); }
if (o.cut != null || o.keepX || o.keepZ) { // what sticks out of the flat side (hooks) goes: that side lies on the back
  const lim = o.cut != null ? hi[2] - (hi[0] - lo[0]) * o.cut : Infinity, [from, to] = (o.keepX ?? [0, 1]).map((k) => lo[0] + (hi[0] - lo[0]) * k), [near, far] = (o.keepZ ?? [0, 1]).map((k) => lo[2] + (hi[2] - lo[2]) * k); lo[0] = lo[1] = lo[2] = 9e9; hi[0] = hi[1] = hi[2] = -9e9;
  for (const p of prims) { const A = p.getAttribute('POSITION'), I = p.getIndices(), keep = [], v = []; for (let i = 0; i < I.getCount(); i += 3) { const t = [0, 1, 2].map((k) => I.getScalar(i + k)); if (t.every((j) => { A.getElement(j, v); return v[2] <= lim && v[0] >= from && v[0] <= to && v[2] >= near && v[2] <= far; })) { keep.push(...t); for (const j of t) A.getElement(j, v).forEach((c, k) => { lo[k] = Math.min(lo[k], c); hi[k] = Math.max(hi[k], c); }); } } I.setArray(new Uint32Array(keep)); }
}
const mid = lo.map((v, k) => (v + hi[k]) / 2), w = o.unit === 'y' ? hi[1] - lo[1] : hi[0] - lo[0]; for (const p of prims) { const A = p.getAttribute('POSITION'), v = []; for (let i = 0; i < A.getCount(); i++) { A.getElement(i, v); A.setElement(i, v.map((c, k) => (c - mid[k]) / w)); } }
for (const m of d.getRoot().listMaterials()) { m.setNormalTexture(null).setOcclusionTexture(null).setMetallicRoughnessTexture(null).setMetallicFactor(0).setRoughnessFactor(0.75); const t = m.getBaseColorTexture(); t.setImage(new Uint8Array(await sharp(t.getImage()).removeAlpha().resize(o.tex, o.tex).linear(o.gain, 0).jpeg({ quality: 84 }).toBuffer())).setMimeType('image/jpeg'); }
const have = prims.reduce((s, p) => s + p.getIndices().getCount() / 3, 0);
await d.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: Math.min(1, o.faces / have), error: o.err ?? 0.004 }), prune(), dedup(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(out, d); console.log(out, (fs.statSync(out).size / 1e6).toFixed(2), 'MB', have | 0, 'faces in', prims.reduce((s, p) => s + p.getIndices().getCount() / 3, 0) | 0, 'out', 'size', hi.map((v, k) => ((v - lo[k]) / w).toFixed(2)).join(' '));
