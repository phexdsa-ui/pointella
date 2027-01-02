// Phone versions of what a character wears, cloth and hair (docs/characters.md, "Cloth and hair for a phone"):
//   node src/chars/cast/bake-worn.mjs --modules <node_modules> [piece ...] [--out <folder>]        no piece: all in PHONE below
// Takes a worn model (worn.js) and writes its phone version: about an eighth of the triangles, few corners of their own, the same bones, weights and
// place. What the missing triangles showed, folds, seams and locks, goes into a picture of which way the surface looks (a normal picture), and the
// colours and the shine go from the old pictures into new ones, laid out anew so that the corners are shared. The full ones stay as they are.
// <node_modules>, outside the repo: npm i three@0.170.0 three-mesh-bvh@0.7.8 watlas @gltf-transform/core @gltf-transform/functions @gltf-transform/extensions meshoptimizer sharp
import { createRequire } from 'node:module';
import { join, basename, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import fs from 'node:fs';

// piece: [from, to, triangles, pixels of the colour and the normal picture, how far its two sides are drawn apart (an inside of its own would come through the leather in big triangles; world units, a person is 10 tall)]; no pixels: it keeps its pictures and their places (few seams, no fine detail)
export const PHONE = {
  'ivan-skirt': ['warrior/coat/skirt.glb', 'warrior/coat/skirt-phone.glb', 14000, 2048],
  'ivan-cape': ['warrior/coat/cape.glb', 'warrior/coat/cape-phone.glb', 9000, 2048],
  'ivan-hair': ['warrior/coat/hair.glb', 'warrior/coat/hair-phone.glb', 14000, 1024],
  'vesper-coat': ['femme-fatale/coat/coat.glb', 'femme-fatale/coat/coat-phone.glb', 14000, 2048],
  'vesper-hair': ['femme-fatale/coat/hair.glb', 'femme-fatale/coat/hair-phone.glb', 14000, 1024],
  'nyx-coat': ['punk-woman/coat/coat.glb', 'punk-woman/coat/coat-phone.glb', 18000, 2048, 0.05],
  'nova-coat': ['mechanic/coat/coat.glb', 'mechanic/coat/coat-phone.glb', 16000, 2048],
  'delinda-skirt': ['delinda/coat/skirt.glb', 'delinda/coat/skirt-phone.glb', 16000, 2048],
  'delinda-hair': ['delinda/coat/hair.glb', 'delinda/coat/hair-phone.glb', 14000, 1024],
  'future-skirt': ['future/gown/skirt.glb', 'future/gown/skirt-phone.glb', 14000, 2048],
  'future-hair': ['future/hair.glb', 'future/gown/hair-phone.glb', 20000, 2048],
  'future-sleeve-l': ['future/gown/sleeve-l.glb', 'future/gown/sleeve-l-phone.glb', 3000, 0],
  'future-sleeve-r': ['future/gown/sleeve-r.glb', 'future/gown/sleeve-r-phone.glb', 3000, 0],
};

const args = process.argv.slice(2), take = (name) => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; }, NM = take('--modules'), OUT = take('--out');
if (!NM) { console.error('usage: node src/chars/cast/bake-worn.mjs --modules <node_modules> [piece ...] [--out <folder>]'); process.exit(1); }
const load = async (name) => { const x = await import(pathToFileURL(createRequire(join(NM, 'x.js')).resolve(name))); return name === 'sharp' ? x.default : x; };
const { NodeIO } = await load('@gltf-transform/core'), { ALL_EXTENSIONS } = await load('@gltf-transform/extensions'), { dequantize, meshopt, prune } = await load('@gltf-transform/functions');
const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await load('meshoptimizer'), sharp = await load('sharp'), THREE = await load('three'), { MeshBVH } = await load('three-mesh-bvh'), watlas = await load('watlas');
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready, watlas.Initialize()]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
const MODELS = fileURLToPath(new URL('./models/', import.meta.url)), WEBP = ALL_EXTENSIONS.find((X) => X.EXTENSION_NAME === 'EXT_texture_webp');

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const three = (A, i) => [A[i * 3], A[i * 3 + 1], A[i * 3 + 2]], blend = (a, b, c, g, h) => a.map((x, k) => x * (1 - g - h) + b[k] * g + c[k] * h);
// a picture to be read between its dots; at most `most` wide, so a dot of the new one doesn't fall between dots of the old
async function reader(texture, most) {
  if (!texture) return null; const { data, info } = await sharp(texture.getImage()).resize({ width: most, withoutEnlargement: true }).removeAlpha().raw().toBuffer({ resolveWithObject: true }), W = info.width, H = info.height, n = info.channels, wrap = (v, m) => ((v % m) + m) % m;
  return (u, v) => { const x = u * W - 0.5, y = v * H - 0.5, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, at = (a, b, k) => data[(wrap(b, H) * W + wrap(a, W)) * n + Math.min(k, n - 1)]; return [0, 1, 2].map((k) => (at(x0, y0, k) * (1 - fx) + at(x0 + 1, y0, k) * fx) * (1 - fy) + (at(x0, y0 + 1, k) * (1 - fx) + at(x0 + 1, y0 + 1, k) * fx) * fy); };
}
// which way u and v of a picture run over a triangle, as the shader has it (three's getTangentFrame): both flat on the normal, the longer one 1 long
function frame(N, e1, e2, d1, d2) { const a = cross(e2, N), b = cross(N, e1), T = a.map((x, k) => x * d1[0] + b[k] * d2[0]), B = a.map((x, k) => x * d1[1] + b[k] * d2[1]), m = Math.max(dot(T, T), dot(B, B)), s = m ? 1 / Math.sqrt(m) : 0; return [T.map((x) => x * s), B.map((x) => x * s)]; }

// how big one of a model's own units is in the world
const unitOf = (d, p) => { const node = d.getRoot().listNodes().find((x) => x.getMesh()?.listPrimitives().includes(p)); return node?.getWorldScale()[0] || 1; };

for (const id of args.length ? args : Object.keys(PHONE)) {
  const [from, to, FACES, PIXELS, APART = 0] = PHONE[id], d = await io.read(join(MODELS, from)), out = OUT ? join(OUT, basename(dirname(to)) + '-' + basename(to)) : join(MODELS, to);
  await d.transform(dequantize()); const prims = d.getRoot().listMeshes().flatMap((x) => x.listPrimitives()), p = prims[0]; if (prims.length !== 1) throw new Error(`${id}: ${prims.length} meshes, made for one`);
  const get = (s) => p.getAttribute(s).getArray(), P = new Float32Array(get('POSITION')), N = new Float32Array(get('NORMAL')), U = new Float32Array(get('TEXCOORD_0')), J = new Uint16Array(get('JOINTS_0')), W = new Float32Array(get('WEIGHTS_0')), I = new Uint32Array(p.getIndices().getArray()), n = P.length / 3, mat = p.getMaterial();
  // 1. fewer triangles: corners in one place count as one, whatever their place in the picture; those that stay keep their bones and weights
  const same = new Map(), at = new Uint32Array(n); for (let i = 0; i < n; i++) { const k = `${P[i * 3]},${P[i * 3 + 1]},${P[i * 3 + 2]}`; if (!same.has(k)) same.set(k, i); at[i] = same.get(k); }
  const wide = PIXELS ? 3 : 5, A = new Float32Array(n * wide); for (let i = 0; i < n; i++) { A.set(N.subarray(i * 3, i * 3 + 3), i * wide); if (!PIXELS) A.set(U.subarray(i * 2, i * 2 + 2), i * wide + 3); }
  const [left, off] = MeshoptSimplifier.simplifyWithAttributes(I, P, 3, A, wide, PIXELS ? [0.15, 0.15, 0.15] : [0.15, 0.15, 0.15, 0.5, 0.5], null, FACES * 3, 1, PIXELS ? ['Permissive', 'Prune'] : ['LockBorder']);
  const buffer = d.getRoot().listBuffers()[0], put = (name, type, array) => p.setAttribute(name, d.createAccessor().setType(type).setArray(array).setBuffer(buffer));
  let own, index, uv, nor, charts = 0;
  if (!PIXELS) { const no = new Map(); own = []; index = left.map((i) => { if (!no.has(i)) { no.set(i, own.length); own.push(i); } return no.get(i); }); uv = own.flatMap((i) => [U[i * 2], U[i * 2 + 1]]); nor = own.flatMap((i) => three(N, i)); } else {
    // 2. the new form, its light soft over it, and a layout of its own in the picture
    const no = new Map(), mine = [], small = Uint32Array.from(left, (i) => { const k = at[i]; if (!no.has(k)) { no.set(k, mine.length); mine.push(k); } return no.get(k); }), Q = Float32Array.from(mine.flatMap((i) => three(P, i))), S = new Float32Array(Q.length);
    for (let t = 0; t < small.length; t += 3) { const v = [small[t], small[t + 1], small[t + 2]], q = cross(sub(three(Q, v[1]), three(Q, v[0])), sub(three(Q, v[2]), three(Q, v[0]))); for (const i of v) for (let k = 0; k < 3; k++) S[i * 3 + k] += q[k]; } for (let i = 0; i < mine.length; i++) S.set(unit(three(S, i)), i * 3);
    const atlas = new watlas.Atlas(); atlas.addMesh({ vertexPositionData: Q, vertexCount: mine.length, vertexPositionStride: 12, vertexNormalData: S, vertexNormalStride: 12, indexData: small, indexCount: small.length });
    atlas.generate({ maxIterations: 4, maxCost: 6, normalDeviationWeight: 1, normalSeamWeight: 1 }, { resolution: PIXELS, padding: 4, bilinear: true, rotateCharts: true }); const M = atlas.getMesh(0), w = atlas.width, h = atlas.height, fit = Math.max(w, h); charts = atlas.chartCount;
    index = new Uint32Array(M.indexCount); M.getIndexArray(index); own = []; uv = []; nor = []; for (let i = 0; i < M.vertexCount; i++) { const v = M.getVertex(i); own.push(mine[v.xref]); uv.push(v.uv[0] / fit, v.uv[1] / fit); nor.push(...three(S, v.xref)); } atlas.delete();
    // 3. each dot of the new pictures: the spot on the full surface that looks the same way, its colour, its shine, and which way it looks as seen from the new form
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setIndex(new THREE.BufferAttribute(I.slice(), 1)); const bvh = new MeshBVH(geo, { maxLeafTris: 6 }), G = geo.index.array, size = geo.boundingBox ?? (geo.computeBoundingBox(), geo.boundingBox), reach = size.getSize(new THREE.Vector3()).length() / 12;
    const colour = await reader(mat.getBaseColorTexture(), PIXELS), shine = await reader(mat.getMetallicRoughnessTexture(), PIXELS), bumps = await reader(mat.getNormalTexture(), PIXELS), q = new THREE.Vector3(), hit = new THREE.Vector3(), bary = new THREE.Vector3(), tri = new THREE.Triangle();
    const near = (x, way) => { q.set(...x); let best = reach * reach, face = -1, spot = null; bvh.shapecast({ boundsTraverseOrder: (b) => b.distanceToPoint(q), intersectsBounds: (b, leaf, score) => score * score < best, intersectsTriangle: (T, f) => {
      const a = G[f * 3], b = G[f * 3 + 1], c = G[f * 3 + 2]; if ((N[a * 3] + N[b * 3] + N[c * 3]) * way[0] + (N[a * 3 + 1] + N[b * 3 + 1] + N[c * 3 + 1]) * way[1] + (N[a * 3 + 2] + N[b * 3 + 2] + N[c * 3 + 2]) * way[2] < 0) return false; T.closestPointToPoint(q, hit); const l = hit.distanceToSquared(q); if (l < best) { best = l; face = f; spot = hit.clone(); } return false; } });
      if (face < 0) return null; const v = [G[face * 3], G[face * 3 + 1], G[face * 3 + 2]]; tri.set(...v.map((i) => new THREE.Vector3(...three(P, i)))); if (!tri.getBarycoord(spot, bary)) return null; return [v, bary.y, bary.z]; };
    const px = PIXELS * PIXELS, C = new Float32Array(px * 3), R = new Float32Array(px * 3), B = new Float32Array(px * 3), full = new Uint8Array(px); let lost = 0;
    for (let t = 0; t < index.length; t += 3) {
      const v = [index[t], index[t + 1], index[t + 2]], X = v.map((i) => three(P, own[i])), Y = v.map((i) => nor.slice(i * 3, i * 3 + 3)), c = v.map((i) => [uv[i * 2] * PIXELS, uv[i * 2 + 1] * PIXELS]), D = (c[1][0] - c[0][0]) * (c[2][1] - c[0][1]) - (c[2][0] - c[0][0]) * (c[1][1] - c[0][1]); if (Math.abs(D) < 1e-9) continue;
      const e1 = sub(X[1], X[0]), e2 = sub(X[2], X[0]), d1 = [(c[1][0] - c[0][0]) / PIXELS, (c[1][1] - c[0][1]) / PIXELS], d2 = [(c[2][0] - c[0][0]) / PIXELS, (c[2][1] - c[0][1]) / PIXELS], face = unit(cross(e1, e2));
      for (let y = Math.max(0, Math.floor(Math.min(...c.map((k) => k[1])) - 1)); y <= Math.min(PIXELS - 1, Math.ceil(Math.max(...c.map((k) => k[1])))); y++) for (let x = Math.max(0, Math.floor(Math.min(...c.map((k) => k[0])) - 1)); x <= Math.min(PIXELS - 1, Math.ceil(Math.max(...c.map((k) => k[0])))); x++) {
        let g = ((x + 0.5 - c[0][0]) * (c[2][1] - c[0][1]) - (c[2][0] - c[0][0]) * (y + 0.5 - c[0][1])) / D, h = ((c[1][0] - c[0][0]) * (y + 0.5 - c[0][1]) - (x + 0.5 - c[0][0]) * (c[1][1] - c[0][1])) / D; if (g < -1e-4 || h < -1e-4 || g + h > 1.0001) continue;
        const o = y * PIXELS + x; if (full[o]) continue; const S0 = unit(blend(...Y, g, h)), r = near(blend(...X, g, h), face); if (!r) { lost++; continue; } const [f, a, b] = r, tu = blend(...f.map((i) => [U[i * 2], U[i * 2 + 1]]), a, b); let way = unit(blend(...f.map((i) => three(N, i)), a, b));
        if (bumps) { const E = f.map((i) => three(P, i)), z = f.map((i) => [U[i * 2], U[i * 2 + 1]]), [T, V] = frame(way, sub(E[1], E[0]), sub(E[2], E[0]), [z[1][0] - z[0][0], z[1][1] - z[0][1]], [z[2][0] - z[0][0], z[2][1] - z[0][1]]), m = bumps(tu[0], tu[1]).map((k) => k / 127.5 - 1), s = mat.getNormalScale(); way = unit(way.map((k, i) => k * m[2] + T[i] * m[0] * s - V[i] * m[1] * s)); }
        const [T, V] = frame(S0, e1, e2, d1, d2), det = dot(T, cross(V, S0)); let m = [0, 0, 1]; if (Math.abs(det) > 1e-6) m = [dot(way, cross(V, S0)) / det, -dot(T, cross(way, S0)) / det, dot(T, cross(V, way)) / det]; m[2] = Math.max(0.15, m[2]); m = unit(m);
        full[o] = 1; C.set(colour(tu[0], tu[1]), o * 3); if (shine) R.set(shine(tu[0], tu[1]), o * 3); B.set(m, o * 3);
      }
    }
    // the gaps between the pieces take on what lies beside them, or dark lines show at the seams from afar
    let edge = full; for (let k = 0; k < 12; k++) { const next = edge.slice(); for (let y = 0; y < PIXELS; y++) for (let x = 0; x < PIXELS; x++) { const o = y * PIXELS + x; if (edge[o]) continue; let c = 0; const s = new Float32Array(9); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]]) { const X = x + a, Y = y + b, i = Y * PIXELS + X; if (X < 0 || Y < 0 || X >= PIXELS || Y >= PIXELS || !edge[i]) continue; c++; for (let j = 0; j < 3; j++) { s[j] += C[i * 3 + j]; s[3 + j] += R[i * 3 + j]; s[6 + j] += B[i * 3 + j]; } } if (c) { next[o] = 1; for (let j = 0; j < 3; j++) { C[o * 3 + j] = s[j] / c; R[o * 3 + j] = s[3 + j] / c; B[o * 3 + j] = s[6 + j] / c; } } } edge = next; }
    for (let o = 0; o < px; o++) if (!edge[o]) { B[o * 3 + 2] = 1; R[o * 3 + 1] = 200; C.set([60, 50, 50], o * 3); }
    const raw = (F, f) => sharp(Buffer.from(Uint8Array.from(F, (x) => Math.max(0, Math.min(255, Math.round(f(x)))))), { raw: { width: PIXELS, height: PIXELS, channels: 3 } }), picture = async (name, s, quality) => d.createTexture(name).setMimeType('image/webp').setImage(new Uint8Array(await s.webp({ quality }).toBuffer()));
    mat.setBaseColorTexture(await picture('colour', raw(C, (x) => x), 86)).setNormalTexture(await picture('folds', raw(B, (x) => x * 127.5 + 127.5), 90)).setNormalScale(1); if (shine) mat.setMetallicRoughnessTexture(await picture('shine', raw(R, (x) => x).resize(PIXELS / 2), 84)); d.createExtension(WEBP).setRequired(true);
    if (lost) console.log(id, `${lost} dots found no surface near them`);
  }
  const pick = (X, w, T) => { const o = new T(own.length * w); own.forEach((i, k) => o.set(X.subarray(i * w, i * w + w), k * w)); return o; };
  for (const s of p.listSemantics()) p.setAttribute(s, null); const place = pick(P, 3, Float32Array); if (APART) { const scale = unitOf(d, prims[0]); for (let i = 0; i < place.length; i++) place[i] += nor[i] * APART / 10 / scale; } /* the files are made for a person 1 tall */ put('POSITION', 'VEC3', place); put('NORMAL', 'VEC3', Float32Array.from(nor)); put('TEXCOORD_0', 'VEC2', Float32Array.from(uv)); put('JOINTS_0', 'VEC4', pick(J, 4, Uint16Array)); put('WEIGHTS_0', 'VEC4', pick(W, 4, Float32Array));
  p.setIndices(d.createAccessor().setType('SCALAR').setArray(own.length > 65535 ? Uint32Array.from(index) : Uint16Array.from(index)).setBuffer(buffer));
  await d.transform(prune({ keepExtras: true, keepAttributes: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(out, d);
  console.log(id, `${I.length / 3} -> ${index.length / 3} triangles, ${n} -> ${own.length} corners, ${charts} pieces, off by ${(off * 100).toFixed(2)} %,`, `${Math.round(fs.statSync(join(MODELS, from)).size / 1000)} -> ${Math.round(fs.statSync(out).size / 1000)} kB`);
}
