// Several layers of clothes onto a character, a skirt with a coat over it (docs/characters.md, "What swings"): files that src/chars/worn.js puts on.
// dress.mjs makes one open coat with sleeves; here every layer hangs on ONE closed net of swinging points, so they can't go through each other.
//
//   node outfit.mjs <settings.json>
//
// Copy it beside a node_modules that has three, @gltf-transform/core, /extensions, /functions, meshoptimizer and sharp.
// settings: { rigged: 'x.glb', body: 'x-tex.glb' (tripo-body.mjs), out: folder, armpit: [thick, fade], even: rounds, bodice: [y from, y to, |x| up to] blue cloth beside bare arms,
//   gear: [[x from, y from], ...] hard gear further out and up than this lies over the clothes (shoulder plates), clothes are not pushed out of it,
//   net: { columns, rows, waist: [free below, tied above], hem }, tuck: how far the body is drawn in under the clothes,
//   layers: [{ name, file, at: [x, y, z], size: [x, y, z] (shares of its own size), faces, margin, fine, train: [y, y] (a train on the floor: below the first nothing is pushed outwards, from the second up as usual), most: [furthest push, from this height up], open: { edge, to, from, full }: degrees from the front where its front edge is and where it goes, from this height down to that }] from the inside out; the first carries the net,
//   cape: { file, at, size, faces, seam, armhole, band, corner, long, wide, back, folds, lining: { colour } } a cape made of a sleeveless coat: its back (from `seam` degrees), and along both edges
//     its own front border (`band` wide, wider at the hem), spread out behind; it hangs on the shoulders by a net of its own,
//   hair: { file, at, size, faces, front: [z, z] (cut off before the first, sunk into his own hair up to the second), columns, rows, top, hem, side: degrees from the front where it begins } long hair behind the ears }
// Places are world units with the character ten tall, its middle at 0, facing +z. The models are Tripo's: they face +x, one unit high;
// Rodin's (`facing: 'z'` on a layer) face +z and are two units high. `single: true`: cloth with a thin inside of its own is drawn from one side, or the inside comes through the outside in a deep fold (Delinda's gown).
import { readFileSync, mkdirSync, statSync } from 'node:fs';
import * as THREE from 'three'; import sharp from 'sharp';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, prune } from '@gltf-transform/functions'; import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const C = JSON.parse(readFileSync(process.argv[2])), io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
mkdirSync(C.out, { recursive: true });
const TAU = 2 * Math.PI, V = (...a) => new THREE.Vector3(...a), smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const NET = { columns: 20, rows: 8, waist: [0.5, 1.0], hem: -4, ...C.net };

// ---- meshes: points split by the texture are one, their neighbours, evening out
function weld(P) { const met = new Map(), one = new Uint32Array(P.length / 3), first = []; for (let i = 0; i < one.length; i++) { const k = `${P[i * 3].toFixed(4)},${P[i * 3 + 1].toFixed(4)},${P[i * 3 + 2].toFixed(4)}`; if (!met.has(k)) { met.set(k, first.length); first.push(i); } one[i] = met.get(k); } return { one, first }; }
function beside(m, one, I) { const near = Array.from({ length: m }, () => new Set()); for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = one[I[t + k]], b = one[I[t + (k + 1) % 3]]; if (a !== b) { near[a].add(b); near[b].add(a); } } return near.map((x) => Uint32Array.from(x)); }
function joined(near, P, far) { // parts that only lie side by side are neighbours too (at most a dozen more each)
  const cells = new Map(), key = (a, b, c) => (a + 5000) * 1e8 + (b + 5000) * 1e4 + c + 5000, at = (i) => [0, 1, 2].map((k) => Math.floor(P[i * 3 + k] / far));
  for (let i = 0; i < near.length; i++) { const k = key(...at(i)); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i); }
  return near.map((l, i) => { const own = new Set(l), c = at(i); let more = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) for (const j of cells.get(key(c[0] + a, c[1] + b, c[2] + e)) ?? []) { if (more > 11) break; if (j === i || own.has(j) || Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]) > far) continue; own.add(j); more++; } return Uint32Array.from(own); });
}
function even(near, D, wide, rounds, hold) { for (let r = 0; r < rounds; r++) { const N = D.slice(); for (let i = 0; i < near.length; i++) { const l = near[i]; if (!l.length || hold?.[i]) continue; for (let k = 0; k < wide; k++) { let s = 0; for (const j of l) s += D[j * wide + k]; N[i * wide + k] = 0.5 * D[i * wide + k] + 0.5 * s / l.length; } } D.set(N); } }

// ---- the body
const raw = readFileSync(C.rigged), G = new THREE.Group();
const gltf = await new Promise((yes, no) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), '', yes, no));
G.add(gltf.scene); gltf.scene.rotation.y = -Math.PI / 2; G.scale.setScalar(10); G.updateMatrixWorld(true);
let mesh; gltf.scene.traverse((o) => { if (o.isSkinnedMesh) mesh = o; });
const bones = mesh.skeleton.bones, names = bones.map((b) => b.name), wide = bones.length, toMesh = mesh.matrixWorld.clone().invert(), isArm = names.map((x) => /Upperarm|Forearm|Elbow|Hand|Thumb|Index|Mid|Ring|Pinky/.test(x));
const g0 = mesh.geometry, n0 = g0.attributes.position.count, body = new Float32Array(n0 * 3); { const v = V(); for (let i = 0; i < n0; i++) v.fromBufferAttribute(g0.attributes.position, i).applyMatrix4(mesh.matrixWorld).toArray(body, i * 3); }
const bw = weld(body), bm = bw.first.length, bP = new Float32Array(bm * 3), D = new Float32Array(bm * wide), bI = g0.index.array; bw.first.forEach((i, j) => bP.set(body.subarray(i * 3, i * 3 + 3), j * 3));
{ // the bones' pull evened out once, for body and clothes alike (docs: why)
  const { skinIndex: I, skinWeight: W } = g0.attributes, hold = new Uint8Array(bm);
  bw.first.forEach((i, j) => { for (let k = 0; k < 4; k++) { const b = I.getComponent(i, k), w = W.getComponent(i, k); D[j * wide + b] += w; if (w > 0.05 && /Hand|Thumb|Index|Mid|Ring|Pinky|Head|Neck|Foot|Toe/.test(names[b])) hold[j] = 1; } });
  const spine = names.indexOf('Spine02'), arm = new THREE.Line3(), v = V(), away = V(), [thick, fade] = C.armpit ?? [0.42, 0.3]; let freed = 0;
  for (const S of ['L', 'R']) { const us = ['Upperarm', 'UpperarmTwist01', 'UpperarmTwist02'].map((x) => names.indexOf(`${S}_${x}`)).filter((x) => x >= 0); bones[us[0]].getWorldPosition(arm.start); bones[names.indexOf(`${S}_Forearm`)].getWorldPosition(arm.end);
    for (let i = 0; i < bm; i++) { v.fromArray(bP, i * 3); if (Math.abs(v.x) > Math.abs(arm.start.x) || v.y > arm.start.y) continue; const off = smooth(thick, thick + fade, arm.closestPointToPoint(v, true, away).distanceTo(v)); for (const u of us) { const w = D[i * wide + u] * off; if (w > 0) { D[i * wide + u] -= w; D[i * wide + spine] += w; freed++; } } } }
  if (C.bodice) { // a tight top without sleeves: the arm's bone holds the cloth beside it, which then goes up with the arm. Cloth and skin are told apart by the picture: what is bluer than red
    const d = await io.read(C.body), R = d.getRoot(), p = R.listMeshes()[0].listPrimitives()[0], { data, info } = await sharp(Buffer.from(p.getMaterial().getBaseColorTexture().getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }), at = p.getAttribute('POSITION'), uv = p.getAttribute('TEXCOORD_0'), m = new THREE.Matrix4().makeRotationY(-Math.PI / 2).premultiply(new THREE.Matrix4().makeScale(10, 10, 10)).multiply(new THREE.Matrix4().fromArray(R.listNodes().find((o) => o.getMesh()).getWorldMatrix())), e = [], pts = new Map(), S = 0.06, key = (x, y, z) => `${Math.floor(x / S)},${Math.floor(y / S)},${Math.floor(z / S)}`, [low, high, side] = C.bodice; let n = 0;
    for (let i = 0; i < at.getCount(); i++) { v.fromArray(at.getElement(i, e)).applyMatrix4(m); if (v.y < low || v.y > high || Math.abs(v.x) > side) continue; uv.getElement(i, e); const o = (Math.min(info.height - 1, Math.floor(e[1] * info.height)) * info.width + Math.min(info.width - 1, Math.floor(e[0] * info.width))) * 3, k = key(v.x, v.y, v.z); (pts.get(k) ?? pts.set(k, []).get(k)).push([v.x, v.y, v.z, data[o + 2] > data[o] * 1.05]); }
    for (let j = 0; j < bm; j++) { const [x, y, z] = bP.subarray(j * 3, j * 3 + 3); if (y < low || y > high || Math.abs(x) > side) continue; let best = 9, blue = false; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (let c = -1; c < 2; c++) for (const q of pts.get(key(x + a * S, y + b * S, z + c * S)) ?? []) { const w = Math.hypot(q[0] - x, q[1] - y, q[2] - z); if (w < best) { best = w; blue = q[3]; } }
      if (!blue) continue; let w = 0; for (let b = 0; b < wide; b++) if (isArm[b]) { w += D[j * wide + b]; D[j * wide + b] = 0; } D[j * wide + spine] += w; if (w > 0) n++; } console.log('bodice freed from the arms', n); }
  even(joined(beside(bm, bw.one, bI), bP, 0.08), D, wide, C.even ?? 25, hold); console.log('freed from the arms', freed);
  const J = new Uint8Array(n0 * 4), w4 = new Float32Array(n0 * 4); for (let i = 0; i < n0; i++) { const o = bw.one[i] * wide, l = Array.from(D.subarray(o, o + wide), (w, b) => [b, w]).sort((x, y) => y[1] - x[1]).slice(0, 4), t = l.reduce((x, y) => x + y[1], 0); l.forEach(([b, w], k) => { J[i * 4 + k] = w > 0 ? b : 0; w4[i * 4 + k] = w / t; }); }
  const d = await io.readBinary(new Uint8Array(raw)), R = d.getRoot(), p = R.listMeshes()[0].listPrimitives()[0], acc = (a) => d.createAccessor().setType('VEC4').setArray(a).setBuffer(R.listBuffers()[0]);
  p.setAttribute('JOINTS_0', acc(J)); p.setAttribute('WEIGHTS_0', acc(w4)); await io.write(`${C.out}/body-rigged.glb`, d);
}
const armOf = (j) => { let s = 0; for (let b = 0; b < wide; b++) if (isArm[b]) s += D[j * wide + b]; return s; }, bodyArm = Float32Array.from({ length: bm }, (_, j) => armOf(j)), gear = (x, y) => (C.gear ?? []).some(([a, b]) => Math.abs(x) > a && y > b);

// ---- round her, a map by angle and height: how far out something lies
const A = 120, HIGH = 0.1, Y0 = -5.2, ROWS = 90, mid = C.mid ?? 0, turn = (x, z) => { const a = Math.atan2(x, z - mid); return a < 0 ? a + TAU : a; };
const cell = (x, y, z) => { const r = Math.floor((y - Y0) / HIGH); return r < 0 || r >= ROWS ? -1 : r * A + Math.floor(turn(x, z) / TAU * A) % A; };
function far(P, I, one, keep, most) { // the furthest (or nearest) radius in every cell, from points spread over every triangle
  const M = new Float32Array(A * ROWS).fill(NaN);
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [one[I[t]], one[I[t + 1]], one[I[t + 2]]]; if (keep && !(keep(a) && keep(b) && keep(c))) continue; const long = Math.max(...[[a, b], [b, c], [c, a]].map(([p, q]) => Math.hypot(P[p * 3] - P[q * 3], P[p * 3 + 1] - P[q * 3 + 1], P[p * 3 + 2] - P[q * 3 + 2]))), N = Math.max(1, Math.ceil(long / 0.05));
    for (let u = 0; u <= N; u++) for (let v = 0; u + v <= N; v++) { const w = N - u - v, x = [0, 1, 2].map((k) => (P[a * 3 + k] * u + P[b * 3 + k] * v + P[c * 3 + k] * w) / N), k = cell(...x); if (k < 0) continue; const r = Math.hypot(x[0], x[2] - mid); if (!(M[k] === M[k]) || (most ? r > M[k] : r < M[k])) M[k] = r; } }
  return M;
}
const round8 = (k, f, reach = 1) => { const r = Math.floor(k / A), a = k % A; for (let i = -reach; i <= reach; i++) for (let j = -reach; j <= reach; j++) if (r + i >= 0 && r + i < ROWS) f((r + i) * A + (a + j + A) % A); };
const blur = (M, n) => { for (let g = 0; g < n; g++) { const N = M.slice(); for (let k = 0; k < M.length; k++) { let s = 0, t = 0; round8(k, (j) => { s += M[j]; t++; }); N[k] = s / t; } M.set(N); } return M; };
const look = (M, x, y, z) => { const f = turn(x, z) / TAU * A - 0.5, g = Math.max(0, Math.min(ROWS - 1.001, (y - Y0) / HIGH - 0.5)), a = Math.floor(f), r = Math.floor(g), u = f - a, v = g - r, m = (i, j) => M[i * A + (j + A) % A]; return (m(r, a) * (1 - u) + m(r, a + 1) * u) * (1 - v) + (m(r + 1, a) * (1 - u) + m(r + 1, a + 1) * u) * v; };

// ---- a layer
async function open(s) {
  const d = await io.read(s.file), p = d.getRoot().listMeshes()[0].listPrimitives()[0], at = p.getAttribute('POSITION'), n = at.getCount(), e = [], P0 = new Float32Array(n * 3); p.setAttribute('TANGENT', null);
  for (let i = 0; i < n; i++) { at.getElement(i, e); if (s.facing === 'z') e.splice(0, 3, e[2], e[1], -e[0]); P0[i * 3] = -e[2] * 10 * s.size[0] + s.at[0]; P0[i * 3 + 1] = e[1] * 10 * s.size[1] + s.at[1]; P0[i * 3 + 2] = e[0] * 10 * s.size[2] + s.at[2]; }
  const [I, off] = MeshoptSimplifier.simplify(new Uint32Array(p.getIndices().getArray()), P0, 3, s.faces * 3, 0.02, ['ErrorAbsolute']);
  // only what is still used
  const used = new Map(), order = [], K = Uint32Array.from(I, (i) => { if (!used.has(i)) { used.set(i, order.length); order.push(i); } return used.get(i); }), P1 = new Float32Array(order.length * 3); order.forEach((i, j) => P1.set(P0.subarray(i * 3, i * 3 + 3), j * 3));
  for (const k of p.listSemantics()) { const a = p.getAttribute(k), w = a.getElementSize(), F = new Float32Array(order.length * w); order.forEach((i, j) => { a.getElement(i, e); for (let q = 0; q < w; q++) F[j * w + q] = e[q]; }); p.setAttribute(k, d.createAccessor().setType(a.getType()).setArray(F).setBuffer(d.getRoot().listBuffers()[0])); }
  const { one, first } = weld(P1), P = new Float32Array(first.length * 3); first.forEach((i, j) => P.set(P1.subarray(i * 3, i * 3 + 3), j * 3)); console.log(s.name, 'light:', K.length / 3, 'triangles, at most', off.toFixed(3), 'off');
  const X = { s, d, p, one, P, m: first.length, I: K }; finer(X, s.fine ?? 0.2); return X;
}
// cloth bends only where it has points: every edge longer than `most` is halved (for both its triangles at once, so no crack opens)
function finer(X, most) {
  const P = [...X.P], one = [...X.one], more = X.p.listSemantics().filter((k) => k !== 'POSITION').map((k) => { const a = X.p.getAttribute(k); return { k, a, wide: a.getElementSize(), v: Array.from({ length: a.getCount() }, (_, i) => a.getElement(i, []).slice()).flat() }; }); let I = [...X.I]; const from = I.length / 3;
  const long = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]) > most;
  for (let round = 0; round < 8; round++) { const spot = new Map(), half = new Map(), out = []; let cuts = 0;
    const middle = (i, j) => { const a = one[i], b = one[j]; if (!long(a, b)) return -1; const e = a < b ? `${a},${b}` : `${b},${a}`, h = i < j ? `${i},${j}` : `${j},${i}`; if (half.has(h)) return half.get(h);
      if (!spot.has(e)) { spot.set(e, P.length / 3); for (let k = 0; k < 3; k++) P.push((P[a * 3 + k] + P[b * 3 + k]) / 2); }
      const v = one.length; one.push(spot.get(e)); for (const { v: a2, wide: w } of more) for (let k = 0; k < w; k++) a2.push((a2[i * w + k] + a2[j * w + k]) / 2); half.set(h, v); cuts++; return v; };
    for (let t = 0; t < I.length; t += 3) { let v = [I[t], I[t + 1], I[t + 2]], e = [middle(v[0], v[1]), middle(v[1], v[2]), middle(v[2], v[0])]; const n = e.filter((x) => x >= 0).length;
      if (!n) { out.push(...v); continue; } if (n === 3) { out.push(v[0], e[0], e[2], e[0], v[1], e[1], e[2], e[1], v[2], e[0], e[1], e[2]); continue; }
      const s = n === 1 ? e.findIndex((x) => x >= 0) : (e.findIndex((x) => x < 0) + 1) % 3; v = [v[s], v[(s + 1) % 3], v[(s + 2) % 3]]; e = [e[s], e[(s + 1) % 3]];
      if (n === 1) out.push(v[0], e[0], v[2], e[0], v[1], v[2]); else out.push(e[0], v[1], e[1], v[0], e[0], e[1], v[0], e[1], v[2]); }
    I = out; if (!cuts) break; }
  for (const { k, a, v } of more) X.p.setAttribute(k, X.d.createAccessor().setType(a.getType()).setArray(new Float32Array(v)).setBuffer(X.d.getRoot().listBuffers()[0]));
  Object.assign(X, { P: Float32Array.from(P), one: Uint32Array.from(one), m: P.length / 3, I: Uint32Array.from(I) }); console.log('finer:', from, 'to', I.length / 3);
}
const merge = (M, N) => M.map((x, i) => (Number.isNaN(x) ? N[i] : Number.isNaN(N[i]) ? x : Math.max(x, N[i])));

const HIGHEST = C.pushTo ?? [2.6, 3.0], free = (j) => bodyArm[j] < 0.45 && !gear(bP[j * 3], bP[j * 3 + 1]);
const skin = far(bP, bI, bw.one, free, true); let under = skin; const layers = [];
for (const s of C.layers) {
  const X = await open(s), { P } = X, margin = s.margin ?? 0.08;
  // a coat worn open: its front edges go round to the sides, all of its cloth a little with them
  if (s.open) { const o = { from: 1.6, full: 0.2, edge: 12, to: 50, ...s.open }, e = o.edge * TAU / 360; for (let i = 0; i < X.m; i++) { const [x, y, z] = P.subarray(i * 3, i * 3 + 3), k = 1 - smooth(o.full, o.from, y); if (k <= 0) continue; const l = Math.hypot(x, z - mid), a = Math.atan2(x, z - mid), to = e + (o.to * TAU / 360 - e) * k, b = Math.PI - (Math.PI - Math.abs(a)) * (Math.PI - to) / (Math.PI - e); P[i * 3] = Math.sign(a) * Math.sin(b) * l; P[i * 3 + 2] = mid + Math.cos(b) * l; } }
  // straight out from her middle, all of a layer at one place alike, so its own two skins stay in order
  for (let r = 0; r < 4; r++) { const inner = far(P, X.I, X.one, null, false), need = new Float32Array(A * ROWS); let most = 0, sum = 0; for (let k = 0; k < need.length; k++) { const w = under[k] + margin - inner[k]; if (w > 0) { need[k] = w; most = Math.max(most, w); sum++; } } console.log(s.name, 'inside', sum, 'deepest', most.toFixed(2)); if (most < 0.03) break;
    const wideNeed = need.slice(); for (let k = 0; k < need.length; k++) round8(k, (j) => { wideNeed[k] = Math.max(wideNeed[k], need[j]); }, 2); blur(wideNeed, 2);
    for (let i = 0; i < X.m; i++) { const [x, y, z] = P.subarray(i * 3, i * 3 + 3), w = Math.min(look(wideNeed, x, y, z) * (1 - smooth(...HIGHEST, y)) * (s.train ? smooth(...s.train, y) : 1), s.most && y > s.most[1] ? s.most[0] / 4 : 9), l = Math.hypot(x, z - mid) || 1; P[i * 3] += x / l * w; P[i * 3 + 2] += (z - mid) / l * w; } }
  X.outer = far(P, X.I, X.one, null, true); under = merge(under, X.outer); layers.push(X);
}

// ---- the net: lines straight down round her, on the inside of the clothes
const [top, tied] = NET.waist, reach = layers.map((X) => far(X.P, X.I, X.one, null, false)), nodes = [];
for (let c = 0; c < NET.columns; c++) { const a = c / NET.columns * TAU, col = []; for (let r = 0; r < NET.rows; r++) { const y = top - (top - NET.hem) * r / (NET.rows - 1), k = cell(Math.sin(a), y, Math.cos(a) + mid); let got = NaN;
  for (const M of reach) { let s = 0, t = 0; round8(k, (j) => { if (M[j] === M[j]) { s += M[j]; t++; } }, 2); if (t > 3) { got = s / t; break; } } if (Number.isNaN(got)) got = r > 1 ? 2 * col[r - 1] - col[r - 2] : col[r - 1] ?? 1.1; col.push(got); } nodes.push(col); }
for (let g = 0; g < 2; g++) { const N = nodes.map((x) => [...x]); nodes.forEach((col, c) => col.forEach((x, r) => { const L = nodes[(c + NET.columns - 1) % NET.columns][r], R = nodes[(c + 1) % NET.columns][r]; N[c][r] = (2 * x + L + R) / 4; })); nodes.splice(0, nodes.length, ...N); }
const rows = nodes.map((col, c) => col.map((q, r) => { const a = c / NET.columns * TAU; return [Math.sin(a) * q, top - (top - NET.hem) * r / (NET.rows - 1), Math.cos(a) * q + mid].map((x) => +x.toFixed(4)); }));
console.log('net', NET.columns, 'x', NET.rows, 'radius at the top', nodes.map((x) => x[0].toFixed(2)).join(' '));

// ---- who moves with what
const grid = new Map(), CELL = 0.25, gkey = (x, y, z) => ((x + 100) * 1000 + y + 100) * 1000 + z + 100; for (let j = 0; j < bm; j++) { const k = gkey(...[0, 1, 2].map((q) => Math.floor(bP[j * 3 + q] / CELL))); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(j); }
const handy = Float32Array.from({ length: bm }, (_, j) => { let s = 0; for (let b = 0; b < wide; b++) if (/Forearm|Hand|Thumb|Index|Mid|Ring|Pinky|Elbow/.test(names[b])) s += D[j * wide + b]; return s; });
function nearest(x, y, z) { let best = -1, bd = Infinity; const c = [x, y, z].map((q) => Math.floor(q / CELL)); for (let r = 0; r < 16; r++) { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let e = -r; e <= r; e++) { if (Math.max(Math.abs(a), Math.abs(b), Math.abs(e)) < r) continue; for (const j of grid.get(gkey(c[0] + a, c[1] + b, c[2] + e)) ?? []) { if (handy[j] > 0.2 || (y < 1.6 && bodyArm[j] > 0.1)) continue; const q = (bP[j * 3] - x) ** 2 + (bP[j * 3 + 1] - y) ** 2 + (bP[j * 3 + 2] - z) ** 2; if (q < bd) { bd = q; best = j; } } } if (best >= 0 && Math.sqrt(bd) <= r * CELL) break; } return best; }
const own = rows.flatMap((r, i) => r.map((_, k) => `coat_${i}_${k}`)), first = names.length, node = (c, r) => first + ((c + NET.columns) % NET.columns) * NET.rows + r;
for (const X of layers) {
  const { P, m } = X, near = joined(beside(m, X.one, X.I), P, 0.06), W = new Float32Array(m * wide), out = new Array(m);
  for (let i = 0; i < m; i++) { const j = P[i * 3 + 1] > top - 0.2 ? nearest(...P.subarray(i * 3, i * 3 + 3)) : names.length && -1; if (j >= 0) W.set(D.subarray(j * wide, j * wide + wide), i * wide); else W[i * wide + names.indexOf('Hip')] = 1; }
  even(near, W, wide, X.s.soft ?? 10);
  const most = (l, n) => { l = l.filter((x) => x[1] > 0).sort((x, y) => y[1] - x[1]); const off = l[n]?.[1] ?? 0; l = l.slice(0, n).map(([b, w]) => [b, w - off]); const t = l.reduce((s, x) => s + x[1], 0) || 1; return l.map(([b, w]) => [b, w / t]); }; // the last one goes out gently: a bone that drops out tears the cloth
  for (let i = 0; i < m; i++) { const [x, y, z] = P.subarray(i * 3, i * 3 + 3), k = 1 - smooth(top, tied, y), f = turn(x, z) / TAU * NET.columns, c = Math.floor(f), u = f - c, body4 = k < 1 ? most(Array.from(W.subarray(i * wide, i * wide + wide), (w, b) => [b, w]), 4) : [];
    if (k <= 0) { out[i] = body4; continue; } if (y >= top) { out[i] = most([...body4.map(([b, w]) => [b, w * (1 - k)]), [node(c, 0), k * (1 - u)], [node(c + 1, 0), k * u]], 4); continue; }
    const g = Math.min(NET.rows - 1, (top - y) / (top - NET.hem) * (NET.rows - 1)), r = Math.min(NET.rows - 2, Math.floor(g)), v = g - r; out[i] = [[node(c, r), (1 - u) * (1 - v)], [node(c + 1, r), u * (1 - v)], [node(c, r + 1), (1 - u) * v], [node(c + 1, r + 1), u * v]]; }
  await write(X, out, X === layers[0] ? { name: 'coat', on: 'Hip', ring: 'closed', rows } : { name: `${X.s.name}-layer`, on: 'Hip', ring: false, rows: [] }, own);
}
if (C.cape) { // everything is laid out flat first: s along the cloth from the middle of the back, y down, n off its outer side; then hung on a new, wider shape
  const s = { name: 'cape', columns: 13, rows: 9, seam: 95, armhole: 2.15, band: 0.45, corner: [-2.3, 0.9], hold: [2.2, 2.75], long: 1.15, wide: 1.15, back: [1.35, 2.3], round: [1.5, 4.5], folds: 0.16, margin: 0.06, ...C.cape }, X = await open(s), { P, one, m } = X, seam = s.seam * TAU / 360, edge = new Float32Array(ROWS).fill(9);
  const O = far(P, X.I, one, null, true); for (let i = 0; i < m; i++) { const r = Math.floor((P[i * 3 + 1] - Y0) / HIGH); if (P[i * 3 + 2] > 0.2 && r >= 0 && r < ROWS) edge[r] = Math.min(edge[r], Math.abs(P[i * 3])); }
  for (let g = 0; g < 40; g++) { const N = O.slice(); for (let k = 0; k < O.length; k++) if (O[k] !== O[k]) { let t = 0, n = 0; round8(k, (j) => { if (O[j] === O[j]) { t += O[j]; n++; } }); if (n) N[k] = t / n; } O.set(N); } blur(O, 1);
  const arc = (b, y, side) => { let l = 0, q = null; const N = 24; for (let i = 0; i <= N; i++) { const a = Math.PI - b * i / N, x = side * Math.sin(a), z = Math.cos(a), r = look(O, x, y, z + mid), e = [x * r, z * r]; if (q) l += Math.hypot(e[0] - q[0], e[1] - q[1]); q = e; } return l; }; // from the middle of the back to b round
  const sideArc = [-1, 1].map((side) => Float32Array.from({ length: ROWS }, (_, r) => arc(Math.PI - seam, Y0 + (r + 0.5) * HIGH, side))), line = (T, y) => { const g = Math.max(0, Math.min(ROWS - 1.001, (y - Y0) / HIGH - 0.5)), r = Math.floor(g); return T[r] + (T[r + 1] - T[r]) * (g - r); };
  const bandAt = (y) => s.band + (s.corner[1] - s.band) * (1 - smooth(s.corner[0] - 0.8, s.corner[0], y)), F = new Float32Array(m * 3), keep = new Uint8Array(m), long = (y) => (y < 1.5 ? 1.5 + (y - 1.5) * s.long : y), hem = long(-3.6);
  const front = Array.from(edge, (_, r) => { const l = [...edge.slice(Math.max(0, r - 3), r + 4)].filter((x) => x < 9).sort((a, b) => a - b); return l[l.length >> 1] ?? 0.3; }); // the straight front edge, without stray points
  for (let i = 0; i < m; i++) { const [x, y, z] = P.subarray(i * 3, i * 3 + 3), side = x < 0 ? -1 : 1, a = Math.abs(Math.atan2(x, z - mid)), n = Math.hypot(x, z - mid) - look(O, x, y, z);
    if (a >= seam) { F.set([side * arc(Math.PI - a, y, side), y, n], i * 3); keep[i] = 1; } else if (y < s.armhole) { const w = bandAt(y), u = Math.abs(x) - line(front, y); if (u < w + 0.03) { F.set([side * (line(sideArc[side < 0 ? 0 : 1], y) + w - Math.max(0, u)), y, n * 0.8], i * 3); keep[i] = 2; } } }
  X.I = X.I.filter((_, i) => { const t = i - i % 3, k = [0, 1, 2].map((q) => keep[one[X.I[t + q]]]); return k[0] && k[0] === k[1] && k[1] === k[2]; });
  const most = (y, side) => line(sideArc[side < 0 ? 0 : 1], Math.min(y, s.armhole)) + bandAt(y);
  const hang = (l, y, n) => { // the new shape: close to the back at the shoulders, further down a wide shallow bow behind, in folds
    const side = l < 0 ? -1 : 1, d = Math.abs(l), k = 1 - smooth(0.3, 2.3, y), low = 1 - smooth(-3.6, 1.8, y), full = line(sideArc[side < 0 ? 0 : 1], y), r0 = full / (Math.PI - seam), b = d / r0; let x0, z0;
    { let lo = 0, hi = Math.PI - 0.3; if (d <= full) { for (let g = 0; g < 14; g++) { const q = (lo + hi) / 2; if (arc(q, y, side) < d) lo = q; else hi = q; } } else lo = Math.PI - seam + (d - full) / r0; const a = Math.PI - lo, r = look(O, side * Math.sin(Math.max(a, seam)), y, Math.cos(Math.max(a, seam)) + mid) + n; x0 = side * Math.sin(a) * r; z0 = mid + Math.cos(a) * r; }
    const R = s.round[0] + (s.round[1] - s.round[0]) * Math.sqrt(k), wide = d * (1 + (s.wide - 1) * low), f = wide / R, o = n + s.folds * low * Math.cos(wide * TAU / 1.15), zb = -(s.back[0] + (s.back[1] - s.back[0]) * low), x1 = side * Math.sin(f) * (R + o), z1 = zb + R - Math.cos(f) * (R + o);
    return [x0 + (x1 - x0) * k, long(y), z0 + (z1 - z0) * k]; };
  for (let i = 0; i < m; i++) if (keep[i]) P.set(hang(...F.subarray(i * 3, i * 3 + 3)), i * 3);
  for (let r = 0; r < 3; r++) { const inner = far(P, X.I, one, null, false), need = new Float32Array(A * ROWS); let deep = 0; for (let k = 0; k < need.length; k++) { const w = under[k] + s.margin - inner[k]; if (w > 0) { need[k] = Math.min(w, Y0 + k / A * HIGH > 2.3 ? 0.22 : 0.5); deep = Math.max(deep, w); } } console.log('cape inside, deepest', deep.toFixed(2)); if (deep < 0.03) break; const N = need.slice(); for (let k = 0; k < need.length; k++) round8(k, (j) => { N[k] = Math.max(N[k], need[j]); }, 4); blur(N, 6);
    for (let i = 0; i < m; i++) { if (!keep[i]) continue; const [x, y, z] = P.subarray(i * 3, i * 3 + 3), w = look(N, x, y, z) * (1 - smooth(3.2, 3.7, y)) * (1 - smooth(2, 2.5, y) * smooth(0.65, 1.05, Math.abs(x))), l = Math.hypot(x, z - mid) || 1; P[i * 3] += x / l * w; P[i * 3 + 2] += (z - mid) / l * w; } }
  if (s.lining) await golden(X, F, s.lining);
  const [top, tied] = s.hold, bare = (y) => (y < 1.5 ? 1.5 + (y - 1.5) / s.long : y), list = Array.from({ length: s.columns }, (_, c) => { const t = 2 * c / (s.columns - 1) - 1; return Array.from({ length: s.rows }, (_, r) => { const y = bare(top - (top - hem) * r / (s.rows - 1)); return hang(-t * most(y, -t || 1), y, -0.03).map((x) => +x.toFixed(4)); }); });
  const spine = names.indexOf('Spine02'), W = new Array(m), at = (c, r) => first + c * s.rows + r, B = new Float32Array(m * wide);
  for (let i = 0; i < m; i++) { if (!keep[i]) { B[i * wide + spine] = 1; continue; } const j = P[i * 3 + 1] > top - 0.2 ? nearest(...P.subarray(i * 3, i * 3 + 3)) : -1; if (j < 0) { B[i * wide + spine] = 1; continue; } for (let b = 0; b < wide; b++) B[i * wide + (isArm[b] ? spine : b)] += D[j * wide + b]; }
  even(joined(beside(m, one, X.I), P, 0.06), B, wide, 25);
  for (let i = 0; i < m; i++) { if (!keep[i]) { W[i] = [[spine, 1]]; continue; } const l = F[i * 3], y0 = F[i * 3 + 1], y = P[i * 3 + 1], k = 1 - smooth(top, tied, y), t = Math.max(-1, Math.min(1, l / most(y0, l || 1))), f = Math.min(s.columns - 1.001, (1 - t) / 2 * (s.columns - 1)), c = Math.floor(f), u = f - c, g = Math.max(0, Math.min(s.rows - 1.001, (top - y) / (top - hem) * (s.rows - 1))), r = Math.floor(g), v = g - r;
    const own = k ? [[at(c, r), (1 - u) * (1 - v) * k], [at(c + 1, r), u * (1 - v) * k], [at(c, r + 1), (1 - u) * v * k], [at(c + 1, r + 1), u * v * k]] : []; let all = own; if (k < 1) all = [...own, ...Array.from(B.subarray(i * wide, i * wide + wide), (w, b) => [b, w * (1 - k)])].filter((x) => x[1] > 0).sort((x, y2) => y2[1] - x[1]).slice(0, 4); const sum = all.reduce((q, x) => q + x[1], 0) || 1; W[i] = all.map(([b, w]) => [b, w / sum]); }
  await write(X, W, { name: 'cape', on: 'Spine02', ring: 'open', rows: list }, list.flatMap((r, i) => r.map((_, k) => `cape_${i}_${k}`)));
}
if (C.hair) { // long hair that hangs behind the ears, over his own short hair: a net open in front that hangs on the head
  const s = { name: 'hair', columns: 9, rows: 5, top: 4.0, hem: 2.9, side: 70, fine: 0.12, ...C.hair }, X = await open(s), { P, one, m } = X, [cut, sunk] = s.front, keep = (i) => P[i * 3 + 2] < cut || P[i * 3 + 1] < s.top - 0.2;
  X.I = X.I.filter((_, i) => { const t = i - i % 3; return keep(one[X.I[t]]) && keep(one[X.I[t + 1]]) && keep(one[X.I[t + 2]]); });
  for (let i = 0; i < m; i++) { const [x, y, z] = P.subarray(i * 3, i * 3 + 3), k = smooth(sunk, cut, z) * smooth(s.top - 0.3, s.top + 0.1, y) * (s.sink ?? 0.14); if (!k) continue; const l = Math.hypot(x, y - s.top, z) || 1; P[i * 3] -= x / l * k; P[i * 3 + 1] -= (y - s.top) / l * k; P[i * 3 + 2] -= z / l * k; }
  const M = far(P, X.I, one, null, false), from = s.side * TAU / 360, span = TAU - 2 * from, H = names.indexOf('Head'), list = [], N = first, at = (c, r) => N + c * s.rows + r;
  for (let c = 0; c < s.columns; c++) { const a = from + span * c / (s.columns - 1), row = []; for (let r = 0; r < s.rows; r++) { const y = s.top - (s.top - s.hem) * r / (s.rows - 1); let t = 0, n = 0; round8(cell(Math.sin(a), y, Math.cos(a) + mid), (j) => { if (M[j] === M[j]) { t += M[j]; n++; } }, 3); row.push(n ? t / n : row.at(-1) ?? 0.55); } list.push(row.map((q, r) => [Math.sin(a) * q, s.top - (s.top - s.hem) * r / (s.rows - 1), Math.cos(a) * q + mid].map((v) => +v.toFixed(4)))); }
  const W = Array.from({ length: m }, (_, i) => { const [x, y, z] = P.subarray(i * 3, i * 3 + 3); if (y >= s.top) return [[H, 1]]; const f = Math.max(0, Math.min(s.columns - 1.001, (turn(x, z) - from) / span * (s.columns - 1))), g = Math.min(s.rows - 1.001, (s.top - y) / (s.top - s.hem) * (s.rows - 1)), c = Math.floor(f), r = Math.floor(g), u = f - c, v = g - r; return [[at(c, r), (1 - u) * (1 - v)], [at(c + 1, r), u * (1 - v)], [at(c, r + 1), (1 - u) * v], [at(c + 1, r + 1), u * v]]; });
  await write(X, W, { name: 'hair', on: 'Head', ring: 'open', rows: list }, list.flatMap((r, i) => r.map((_, k) => `hair_${i}_${k}`)));
}
// the inside of a cape in one metal colour: painted into its pictures where its inner skin is (s, y, n: laid flat), light and dark as they were
async function golden({ p, one, I }, F, { colour, metal = 0.85, rough = 0.4, deeper = 0.02 }) {
  const sharp = (await import('sharp')).default, m = p.getMaterial(), U = p.getAttribute('TEXCOORD_0'), T = m.getBaseColorTexture(), M = m.getMetallicRoughnessTexture(), read = async (t) => sharp(Buffer.from(t.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }), base = await read(T), S = base.info.width, on = Buffer.alloc(S * S); let n = 0;
  for (let t = 0; t < I.length; t += 3) { const f = [0, 1, 2].map((k) => { const i = one[I[t + k]] * 3; return [F[i], F[i + 1], F[i + 2]]; }), side = (f[1][0] - f[0][0]) * (f[2][1] - f[0][1]) - (f[2][0] - f[0][0]) * (f[1][1] - f[0][1]); if (side <= 0 || (f[0][2] + f[1][2] + f[2][2]) / 3 > -deeper) continue; n++;
    const u = [0, 1, 2].map((k) => U.getElement(I[t + k], []).map((x) => x * S)), xs = u.map((q) => q[0]), ys = u.map((q) => q[1]), d = (u[1][1] - u[2][1]) * (u[0][0] - u[2][0]) + (u[2][0] - u[1][0]) * (u[0][1] - u[2][1]) || 1e-9, slack = 2 / Math.sqrt(Math.abs(d) + 1);
    for (let y = Math.max(0, Math.floor(Math.min(...ys)) - 1); y <= Math.min(S - 1, Math.max(...ys) + 1); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs)) - 1); x <= Math.min(S - 1, Math.max(...xs) + 1); x++) { const a = ((u[1][1] - u[2][1]) * (x + 0.5 - u[2][0]) + (u[2][0] - u[1][0]) * (y + 0.5 - u[2][1])) / d, b = ((u[2][1] - u[0][1]) * (x + 0.5 - u[2][0]) + (u[0][0] - u[2][0]) * (y + 0.5 - u[2][1])) / d; if (a >= -slack && b >= -slack && a + b <= 1 + slack) on[y * S + x] = 1; } }
  const grey = Buffer.alloc(S * S); for (let i = 0; i < S * S; i++) grey[i] = 0.3 * base.data[i * 3] + 0.59 * base.data[i * 3 + 1] + 0.11 * base.data[i * 3 + 2];
  const wide = await sharp(grey, { raw: { width: S, height: S, channels: 1 } }).blur(40).toColourspace('b-w').raw().toBuffer();
  for (let i = 0; i < S * S; i++) if (on[i]) { const k = Math.max(0.45, Math.min(1.5, 0.92 * (grey[i] + 12) / (wide[i] + 12))); for (let c = 0; c < 3; c++) base.data[i * 3 + c] = Math.min(255, colour[c] * k); }
  T.setImage(await sharp(base.data, { raw: { width: S, height: S, channels: 3 } }).jpeg({ quality: 88 }).toBuffer()).setMimeType('image/jpeg');
  const shine = await read(M), q = shine.info.width, z = S / q; for (let i = 0; i < q * q; i++) if (on[Math.floor((Math.floor(i / q) + 0.5) * z) * S + Math.floor((i % q + 0.5) * z)]) { shine.data[i * 3 + 1] = 255 * rough; shine.data[i * 3 + 2] = 255 * metal; }
  M.setImage(await sharp(shine.data, { raw: { width: q, height: q, channels: 3 } }).jpeg({ quality: 90, chromaSubsampling: '4:4:4' }).toBuffer()).setMimeType('image/jpeg'); console.log('golden inside:', n, 'of', I.length / 3, 'triangles');
}
async function write({ s, d, p, P, one, m, I }, W, swing, own) {
  const R = d.getRoot(), n = one.length, rest = new Float32Array(m * 3), pos = new Float32Array(n * 3), nr = new Float32Array(n * 3), J = new Uint16Array(n * 4), w4 = new Float32Array(n * 4), N = new Float32Array(m * 3), a = V(), b = V(), c = V();
  for (let i = 0; i < m; i++) a.fromArray(P, i * 3).applyMatrix4(toMesh).toArray(rest, i * 3);
  for (let t = 0; t < I.length; t += 3) { const f = [one[I[t]], one[I[t + 1]], one[I[t + 2]]]; a.fromArray(rest, f[0] * 3); b.fromArray(rest, f[1] * 3).sub(a); c.fromArray(rest, f[2] * 3).sub(a); b.cross(c); for (const q of f) { N[q * 3] += b.x; N[q * 3 + 1] += b.y; N[q * 3 + 2] += b.z; } }
  for (let i = 0; i < n; i++) { pos.set(rest.subarray(one[i] * 3, one[i] * 3 + 3), i * 3); a.fromArray(N, one[i] * 3).normalize().toArray(nr, i * 3); W[one[i]].forEach(([e, w], k) => { J[i * 4 + k] = e; w4[i * 4 + k] = w; }); }
  const acc = (type, arr) => d.createAccessor().setType(type).setArray(arr).setBuffer(R.listBuffers()[0]); p.setAttribute('POSITION', acc('VEC3', pos)).setAttribute('NORMAL', acc('VEC3', nr)).setAttribute('JOINTS_0', acc('VEC4', J)).setAttribute('WEIGHTS_0', acc('VEC4', w4)).setIndices(acc('SCALAR', I));
  const sc = R.listScenes()[0], me = R.listMeshes()[0]; for (const o of R.listNodes()) o.dispose(); sc.addChild(d.createNode(s.name).setMesh(me)); p.getMaterial().setDoubleSided(!s.single);
  sc.setExtras({ bones: [...names, ...own], layer: s.name, swing });
  await d.transform(prune({ keepAttributes: true, keepExtras: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeWeight: 8, quantizeNormal: 10 })); await io.write(`${C.out}/${s.name}.glb`, d); console.log(s.name, I.length / 3, 'triangles', Math.round(statSync(`${C.out}/${s.name}.glb`).size / 1024), 'KB');
}

// ---- the body is drawn in under the clothes: how far goes along as _TUCK, the page moves it after the tying (worn.js, tuckIn)
{ const cover = under.map((_, k) => layers.some((X) => X.outer[k] === X.outer[k])), depth = Float32Array.from(cover, (x) => (x ? 1 : 0)); for (let g = 0; g < 3; g++) { const N = depth.slice(); for (let k = 0; k < depth.length; k++) round8(k, (j) => { N[k] = Math.min(N[k], depth[j]); }); depth.set(N); } blur(depth, 3); // away from every open edge
  const outer = layers.reduce((M, X) => merge(M, X.outer), new Float32Array(A * ROWS).fill(NaN)), d = await io.read(C.body), R = d.getRoot(), p = R.listMeshes()[0].listPrimitives()[0], m = R.listNodes().find((o) => o.getMesh()).getWorldMatrix(), place = new THREE.Matrix4().makeRotationY(-Math.PI / 2).premultiply(new THREE.Matrix4().makeScale(10, 10, 10)).multiply(new THREE.Matrix4().fromArray(m)), back = place.clone().invert();
  const at = p.getAttribute('POSITION'), n = at.getCount(), e = [], P = new Float32Array(n * 3), v = V(); for (let i = 0; i < n; i++) v.fromArray(at.getElement(i, e)).applyMatrix4(place).toArray(P, i * 3); const { one, first } = weld(P), M = first.length, Q = new Float32Array(M * 3); first.forEach((i, j) => Q.set(P.subarray(i * 3, i * 3 + 3), j * 3));
  const I = p.getIndices().getArray(), near = joined(beside(M, one, I), Q, 0.05), way = new Float32Array(M * 3), deep = new Float32Array(M), a = V(), b = V(), c = V(); for (let t = 0; t < I.length; t += 3) { const f = [one[I[t]], one[I[t + 1]], one[I[t + 2]]]; a.fromArray(Q, f[0] * 3); b.fromArray(Q, f[1] * 3).sub(a); c.fromArray(Q, f[2] * 3).sub(a); b.cross(c); for (const o of f) { way[o * 3] += b.x; way[o * 3 + 1] += b.y; way[o * 3 + 2] += b.z; } }
  for (let i = 0; i < M; i++) a.fromArray(way, i * 3).normalize().toArray(way, i * 3); even(near, way, 3, 12);
  for (let i = 0; i < M; i++) { const [x, y, z] = Q.subarray(i * 3, i * 3 + 3), k = cell(x, y, z), j = nearest(x, y, z), arm = Math.hypot(bP[j * 3] - x, bP[j * 3 + 1] - y, bP[j * 3 + 2] - z) > 0.15 || bodyArm[j] > 0.3; if (k < 0 || arm || gear(x, y) || !(Math.hypot(x, z - mid) < outer[k] + 0.05)) continue; deep[i] = look(depth, x, y, z) * smooth(-3.4, -2.4, y) * (1 - smooth(2.3, 2.9, y)); }
  even(near, deep, 1, 40); const tuck = new Float32Array(n * 3), moved = new Float32Array(n * 3), t = C.tuck ?? 0.15; let some = 0; for (let i = 0; i < n; i++) { const j = one[i], k = t * deep[j]; if (k > 0.002) { a.fromArray(way, j * 3).normalize().multiplyScalar(-k).toArray(tuck, i * 3); some++; } v.fromArray(P, i * 3).applyMatrix4(back).toArray(moved, i * 3); }
  const acc = (x) => d.createAccessor().setType('VEC3').setArray(x).setBuffer(R.listBuffers()[0]); p.setAttribute('POSITION', acc(moved)); p.setAttribute('_TUCK', acc(tuck)); await d.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(`${C.out}/body.glb`, d); console.log('body', I.length / 3, 'triangles, drawn in at', some, 'of', n, 'points'); }
