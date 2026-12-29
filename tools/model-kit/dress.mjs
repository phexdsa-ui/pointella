// A coat and a ponytail onto a character (docs/characters.md, "What swings"): two files that src/chars/worn.js puts on.
//
//   node dress.mjs <settings.json>
//
// Copy it beside a node_modules that has three, three-mesh-bvh, @gltf-transform/core, /extensions, /functions, meshoptimizer and sharp.
// settings: { rigged: 'x.glb', body: 'x-tex.glb' (rodin-character.mjs), out: folder, arm: degrees the arms are lifted to lie in the coat's sleeves,
//   coat: { file, at: [x, y, z], size: [x, y, z], waist: [free below, tied above], columns, rows, margin, fine: the longest edge },
//   hair: { file, at, size, line: [[y, z], ...] the ponytail's middle from the ring down, in the file's own numbers, thick, points } }
// Places are world units with the character ten tall, its middle at 0, facing +z.
// What the files hold: places at rest, in the rigged mesh's own space; JOINTS_0 counts in the list `bones` of the scene's extras; the
// part for addSwing (swing.js) is in extras.swing. A bone named <part>_<line>_<point> is one of that part's.
import { readFileSync, mkdirSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, prune } from '@gltf-transform/functions'; import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer'; import sharp from 'sharp';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const C = JSON.parse(readFileSync(process.argv[2])), io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
mkdirSync(C.out, { recursive: true });
const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, V = (...a) => new THREE.Vector3(...a);

// the body: placed as build-textured.js places it, its arms lifted into the sleeves
const raw = readFileSync(C.rigged), G = new THREE.Group();
const gltf = await new Promise((yes, no) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), '', yes, no));
G.add(gltf.scene); gltf.scene.rotation.y = -Math.PI / 2; G.scale.setScalar(10); G.updateMatrixWorld(true);
let mesh; gltf.scene.traverse((o) => { if (o.isSkinnedMesh) mesh = o; });
const bones = mesh.skeleton.bones, bone = (n) => bones.find((b) => b.name === n), names = bones.map((b) => b.name);
const lift = (n, a) => { const b = bone(n), q = b.parent.getWorldQuaternion(new THREE.Quaternion()), t = new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), a * Math.PI / 180); b.quaternion.premultiply(q.clone().invert().multiply(t).multiply(q)); };
lift('L_Upperarm', C.arm); lift('R_Upperarm', -C.arm); G.updateMatrixWorld(true); mesh.skeleton.update();
const toMesh = mesh.matrixWorld.clone().invert(), M = bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, mesh.skeleton.boneInverses[i]).multiply(mesh.bindMatrix).multiply(toMesh)); // rest in the world -> posed in the world
const BP = mesh.geometry.attributes.position, BN = mesh.geometry.attributes.normal, SI = mesh.geometry.attributes.skinIndex, SW = mesh.geometry.attributes.skinWeight, n0 = BP.count, body = new Float32Array(n0 * 3), dirs = new Float32Array(n0 * 3);
const blend = (list) => { const m = new THREE.Matrix4(); m.elements.fill(0); for (const [i, w] of list) for (let k = 0; k < 16; k++) m.elements[k] += (i < M.length ? M[i].elements[k] : +(k % 5 === 0)) * w; return m; };
for (let i = 0; i < n0; i++) { const m = blend([0, 1, 2, 3].map((k) => [SI.getComponent(i, k), SW.getComponent(i, k)])).multiply(mesh.matrixWorld); V().fromBufferAttribute(BP, i).applyMatrix4(m).toArray(body, i * 3); V().fromBufferAttribute(BN, i).transformDirection(m).toArray(dirs, i * 3); }
const SHEET = 0.38, CELL = 0.25, grid = new Map(), key = (x, y, z) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`;
for (let i = 0; i < n0; i++) { const k = key(...body.subarray(i * 3, i * 3 + 3)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(i); }
function nearest(p, skip) { let best = -1, bd = Infinity; const c = [p.x, p.y, p.z].map((x) => Math.floor(x / CELL));
  for (let r = 1; r < 24; r++) { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (let e = -r; e <= r; e++) { if (r > 1 && Math.max(Math.abs(a), Math.abs(b), Math.abs(e)) < r) continue; for (const i of grid.get(`${c[0] + a},${c[1] + b},${c[2] + e}`) ?? []) { if (skip?.(i)) continue; const d = (body[i * 3] - p.x) ** 2 + (body[i * 3 + 1] - p.y) ** 2 + (body[i * 3 + 2] - p.z) ** 2; if (d < bd) { bd = d; best = i; } } } if (best >= 0 && Math.sqrt(bd) < r * CELL) break; }
  return [best, Math.sqrt(bd)]; }

async function open(s) { // a piece in the world
  const d = await io.read(s.file), p = d.getRoot().listMeshes()[0].listPrimitives()[0], A = p.getAttribute('POSITION').getArray(), n = A.length / 3, pos = new Float32Array(A.length);
  for (let i = 0; i < A.length; i++) pos[i] = A[i] * s.size[i % 3] + s.at[i % 3];
  const I = new Uint32Array(p.getIndices().getArray()), seen = new Map(), one = new Uint32Array(n); let m = 0; // points split by the texture are one
  for (let i = 0; i < n; i++) { const k = `${A[i * 3].toFixed(5)},${A[i * 3 + 1].toFixed(5)},${A[i * 3 + 2].toFixed(5)}`; if (!seen.has(k)) seen.set(k, m++); one[i] = seen.get(k); }
  const P = new Float32Array(m * 3); for (let i = 0; i < n; i++) P.set(pos.subarray(i * 3, i * 3 + 3), one[i] * 3);
  const X = { d, p, raw: A, I, one, m, P, around: () => { const { I, one, m } = X, near = Array.from({ length: m }, () => new Set()); for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = one[I[t + k]], b = one[I[t + (k + 1) % 3]]; if (a !== b) { near[a].add(b); near[b].add(a); } } return near.map((x) => Uint32Array.from(x)); } }; return X;
}

// A generated coat has a lining, a second skin close inside the first; pushed off the body it comes through. Only the outside stays (its
// inside is painted as the lining, worn.js): what looks at the coat's own other side, or, on the trunk, in towards her, is lining
function outside({ P, I, one }, { collar }) {
  const J = I.map((i) => one[i]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P.slice(), 3)); g.setIndex(new THREE.BufferAttribute(J.slice(), 1));
  const bvh = new MeshBVH(g), a = V(), b = V(), c = V(), n = V(), ray = new THREE.Ray(), good = [], T = J.length / 3; let zs = 0, zn = 0; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < 1.2) { zs += P[i + 2]; zn++; } const mid = zs / zn, far = new Map(), deck = (y) => Math.floor(y / 0.25); for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < 1) far.set(deck(P[i + 1]), Math.max(far.get(deck(P[i + 1])) ?? -9, P[i + 2]));
  const bad = new Uint8Array(T); for (let t = 0; t < T; t++) { a.fromArray(P, J[t * 3] * 3); b.fromArray(P, J[t * 3 + 1] * 3); c.fromArray(P, J[t * 3 + 2] * 3); n.copy(b).sub(a).cross(ray.direction.copy(c).sub(a)).normalize(); a.add(b).add(c).divideScalar(3); const deep = far.get(deck(a.y)) - a.z; if (a.y > collar) { if (Math.abs(a.x) < 0.7 && deep > 0.2 && a.z > mid - 0.25 && a.y < collar + 0.6) bad[t] = 1; continue; }
    ray.origin.copy(a).addScaledVector(n, 0.03); ray.direction.copy(n); const h = bvh.raycastFirst(ray, THREE.DoubleSide), trunk = Math.abs(a.x) < 1.0 + Math.max(0, 1 - a.y) * 0.25; if ((!trunk && h && h.distance > 0.12 && h.distance < 1.1) || (trunk && hidden(a, n)) || (Math.abs(a.x) < 0.8 && n.z > -0.3 && a.z > mid - 0.3 && deep > (a.y > 1.6 ? 0.2 : SHEET))) bad[t] = 1; /* the last: a sheet across the open front */ }
  function hidden(a, n) { // nobody outside sees it: every way out from here meets the coat again
    const x = a.x, z = a.z - mid - (a.z > mid ? 0 : 0.25), l = Math.hypot(x, z) || 1, to = Math.atan2(x, z); if ((n.x * x + n.z * z) / l < -0.45) return true;
    for (const e of [0, 0.5, -0.5]) for (const t of [0, 0.35, -0.35, 0.8, -0.8]) { ray.direction.set(Math.sin(to + t), e, Math.cos(to + t)).normalize(); ray.origin.copy(a).addScaledVector(ray.direction, 0.012); const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (!h || h.distance > 1.6) return false; }
    return true;
  }
  // single wrong triangles in a fold go with their neighbours
  const on = new Map(); for (let t = 0; t < T; t++) for (let k = 0; k < 3; k++) { const i = J[t * 3 + k]; if (!on.has(i)) on.set(i, []); on.get(i).push(t); }
  for (let r = 0; r < 6; r++) { const was = bad.slice(); for (let t = 0; t < T; t++) { let x = 0, y = 0; for (let k = 0; k < 3; k++) for (const u of on.get(J[t * 3 + k])) { x += was[u]; y++; } bad[t] = x / y > 0.5 ? 1 : 0; } }
  // what is left of the lining as loose strips
  const up = new Map(), head = (i) => { while (up.get(i) !== i) { up.set(i, up.get(up.get(i))); i = up.get(i); } return i; }; for (let t = 0; t < T; t++) if (!bad[t]) for (let k = 0; k < 3; k++) if (!up.has(J[t * 3 + k])) up.set(J[t * 3 + k], J[t * 3 + k]);
  for (let t = 0; t < T; t++) if (!bad[t]) for (let k = 0; k < 2; k++) up.set(head(J[t * 3 + k]), head(J[t * 3 + k + 1])); const part = new Map(); for (let t = 0; t < T; t++) if (!bad[t]) { const h = head(J[t * 3]), e = part.get(h) ?? { n: 0, y: -9 }; e.n++; e.y = Math.max(e.y, P[J[t * 3] * 3 + 1]); part.set(h, e); }
  const main = Math.max(...[...part.values()].map((e) => e.n)); for (let t = 0; t < T; t++) if (!bad[t]) { const e = part.get(head(J[t * 3])); if (e.n < main && e.y < 1.8) bad[t] = 1; } console.log('pieces', [...part.values()].filter((e) => e.n > 200).map((e) => `${e.n} up to ${e.y.toFixed(1)}`).join(', '));
  for (let t = 0; t < T; t++) if (!bad[t]) good.push(I[t * 3], I[t * 3 + 1], I[t * 3 + 2]); console.log('lining away:', T - good.length / 3, 'of', T); return Uint32Array.from(good);
}
// Cloth bends only where it has points: smooth leather comes as a few big triangles, so every edge longer than `most` is halved until none is.
// An edge is halved for both its triangles at once, also across a seam of the texture, so no crack opens
function finer(X, most) {
  const P = [...X.P], one = [...X.one], more = X.p.listSemantics().filter((k) => k !== 'POSITION').map((k) => { const A = X.p.getAttribute(k); return { k, A, wide: A.getElementSize(), a: [...A.getArray()] }; }); let I = [...X.I], from = I.length / 3;
  const long = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]) > most;
  for (let round = 0; round < 8; round++) {
    const spot = new Map(), half = new Map(), out = []; let cuts = 0;
    const middle = (i, j) => { const a = one[i], b = one[j]; if (!long(a, b)) return -1; const e = a < b ? `${a},${b}` : `${b},${a}`, h = i < j ? `${i},${j}` : `${j},${i}`; if (half.has(h)) return half.get(h);
      if (!spot.has(e)) { spot.set(e, P.length / 3); for (let k = 0; k < 3; k++) P.push((P[a * 3 + k] + P[b * 3 + k]) / 2); }
      const v = one.length; one.push(spot.get(e)); for (const { a, wide } of more) for (let k = 0; k < wide; k++) a.push((a[i * wide + k] + a[j * wide + k]) / 2); half.set(h, v); cuts++; return v; };
    for (let t = 0; t < I.length; t += 3) { let v = [I[t], I[t + 1], I[t + 2]], e = [middle(v[0], v[1]), middle(v[1], v[2]), middle(v[2], v[0])]; const n = e.filter((x) => x >= 0).length;
      if (!n) { out.push(...v); continue; } if (n === 3) { out.push(v[0], e[0], e[2], e[0], v[1], e[1], e[2], e[1], v[2], e[0], e[1], e[2]); continue; }
      const s = n === 1 ? e.findIndex((x) => x >= 0) : (e.findIndex((x) => x < 0) + 1) % 3; v = [v[s], v[(s + 1) % 3], v[(s + 2) % 3]]; e = [e[s], e[(s + 1) % 3]]; // turned so the halved edges come first
      if (n === 1) out.push(v[0], e[0], v[2], e[0], v[1], v[2]); else out.push(e[0], v[1], e[1], v[0], e[0], e[1], v[0], e[1], v[2]); }
    I = out; if (!cuts) break;
  }
  const buf = X.d.getRoot().listBuffers()[0]; for (const { k, A, a } of more) X.p.setAttribute(k, X.d.createAccessor().setType(A.getType()).setArray(A.getArray().constructor.from(a, A.getNormalized() ? Math.round : (x) => x)).setNormalized(A.getNormalized()).setBuffer(buf));
  Object.assign(X, { P: Float32Array.from(P), one: Uint32Array.from(one), m: P.length / 3, I: Uint32Array.from(I) }); console.log('finer:', from, 'to', I.length / 3, 'triangles');
}
const even = (near, D, wide, rounds, hold) => { for (let r = 0; r < rounds; r++) { const N = D.slice(); for (let i = 0; i < near.length; i++) { const l = near[i]; if (!l.length || hold?.[i]) continue; for (let k = 0; k < wide; k++) { let s = 0; for (const j of l) s += D[j * wide + k]; N[i * wide + k] = 0.5 * D[i * wide + k] + 0.5 * s / l.length; } } D.set(N); } };

async function write(X, W, swing, name, keep = null) { // W: for each point [[bone number, weight], ...]
  const { d, p, one, m, P } = X, R = d.getRoot(), n = one.length, pos = new Float32Array(n * 3), J = new Uint16Array(n * 4), w4 = new Float32Array(n * 4), rest = new Float32Array(m * 3), four = [];
  for (let i = 0; i < m; i++) { const a = W[i].filter((x) => x[1] > 0.004).sort((x, y) => y[1] - x[1]).slice(0, 4), t = a.reduce((s, x) => s + x[1], 0) || 1; four[i] = a.map(([b, w]) => [b, w / t]); V().fromArray(P, i * 3).applyMatrix4(blend(four[i]).invert()).applyMatrix4(toMesh).toArray(rest, i * 3); }
  for (let i = 0; i < n; i++) { pos.set(rest.subarray(one[i] * 3, one[i] * 3 + 3), i * 3); four[one[i]].forEach(([b, w], k) => { J[i * 4 + k] = b; w4[i * 4 + k] = w; }); }
  let I = X.I; if (keep) I = I.filter((_, i) => keep[Math.floor(i / 3)]);
  const N = new Float32Array(m * 3), a = V(), b = V(), c = V(); for (let t = 0; t < I.length; t += 3) { const [i, j, k] = [one[I[t]], one[I[t + 1]], one[I[t + 2]]]; a.fromArray(rest, i * 3); b.fromArray(rest, j * 3).sub(a); c.fromArray(rest, k * 3).sub(a); b.cross(c); for (const q of [i, j, k]) { N[q * 3] += b.x; N[q * 3 + 1] += b.y; N[q * 3 + 2] += b.z; } }
  const nr = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.fromArray(N, one[i] * 3).normalize().toArray(nr, i * 3);
  const buf = R.listBuffers()[0], acc = (type, arr) => d.createAccessor().setType(type).setArray(arr).setBuffer(buf); p.setAttribute('TANGENT', null);
  p.setAttribute('POSITION', acc('VEC3', pos)).setAttribute('NORMAL', acc('VEC3', nr)).setAttribute('JOINTS_0', acc('VEC4', J)).setAttribute('WEIGHTS_0', acc('VEC4', w4)).setIndices(acc('SCALAR', I));
  { const used = new Map(), order = []; const K = Uint32Array.from(I, (i) => { if (!used.has(i)) { used.set(i, order.length); order.push(i); } return used.get(i); }); for (const k of p.listSemantics()) { const A = p.getAttribute(k), wide = A.getElementSize(), from = A.getArray(), to = new from.constructor(order.length * wide); order.forEach((i, j) => { for (let e = 0; e < wide; e++) to[j * wide + e] = from[i * wide + e]; }); p.setAttribute(k, acc(A.getType(), to).setNormalized(A.getNormalized())); } p.setIndices(acc('SCALAR', K)); } // only the points still in use
  const own = swing.rows.flatMap((r, i) => r.map((_, k) => `${swing.name}_${i}_${k}`)), sc = R.listScenes()[0], me = R.listMeshes()[0]; for (const o of R.listNodes()) o.dispose(); sc.addChild(d.createNode(swing.name).setMesh(me)); sc.setExtras({ bones: [...names, ...own], swing });
  p.getMaterial().setDoubleSided(true);
  await d.transform(prune({ keepAttributes: true, keepExtras: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeWeight: 8, quantizeNormal: 10 })); await io.write(`${C.out}/${name}.glb`, d);
  console.log(name, I.length / 3, 'triangles', own.length, 'swinging points', Math.round(statSync(`${C.out}/${name}.glb`).size / 1024), 'KB');
}
const round = (a) => a.map((x) => +x.toFixed(4));

// The body's own surface that is always under the coat is cut out of its picture model: it can't show through, and is not drawn for nothing
async function under({ P, I, one }, s) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P.slice(), 3)); g.setIndex(new THREE.BufferAttribute(I.map((i) => one[i]), 1)); const bvh = new MeshBVH(g);
  const d = await io.read(C.body), R = d.getRoot(), prim = R.listMeshes()[0].listPrimitives()[0], A = prim.getAttribute('POSITION'), K = prim.getIndices().getArray(), node = R.listNodes().find((o) => o.getMesh()), m = new THREE.Matrix4().fromArray(node.getWorldMatrix()), e = [], n = A.getCount(), rest = new Float32Array(n * 3), cut = new Uint8Array(n), v = V(), dir = V(), ray = new THREE.Ray();
  const place = new THREE.Matrix4().makeRotationY(-Math.PI / 2).premultiply(new THREE.Matrix4().makeScale(10, 10, 10)).multiply(m); for (let i = 0; i < n; i++) v.fromArray(A.getElement(i, e)).applyMatrix4(place).toArray(rest, i * 3);
  const flat = new Map(), k3 = (x, y, z) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`, home = new Float32Array(n0 * 3); for (let i = 0; i < n0; i++) { v.fromBufferAttribute(BP, i).applyMatrix4(mesh.matrixWorld).toArray(home, i * 3); const k = k3(v.x, v.y, v.z); if (!flat.has(k)) flat.set(k, []); flat.get(k).push(i); }
  const spot = new Map(); let many = 0;
  for (let i = 0; i < n; i++) { const k0 = rest.subarray(i * 3, i * 3 + 3).join(); if (spot.has(k0)) { cut[i] = spot.get(k0); continue; } v.fromArray(rest, i * 3); let best = -1, bd = 9; const c = [v.x, v.y, v.z].map((x) => Math.floor(x / CELL)); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let q = -1; q <= 1; q++) for (const j of flat.get(`${c[0] + a},${c[1] + b},${c[2] + q}`) ?? []) { const x = (home[j * 3] - v.x) ** 2 + (home[j * 3 + 1] - v.y) ** 2 + (home[j * 3 + 2] - v.z) ** 2; if (x < bd) { bd = x; best = j; } }
    let hid = 0; if (best >= 0 && rest[i * 3 + 1] > (s.hides ?? -0.5)) { dir.fromArray(dirs, best * 3); ray.origin.fromArray(body, best * 3).addScaledVector(dir, -0.02); hid = 1; for (const [x, y, z] of [[0, 0, 0], [0.5, 0, 0], [-0.5, 0, 0], [0, 0.5, 0], [0, -0.5, 0], [0, 0, 0.5], [0, 0, -0.5]]) { ray.direction.copy(dir).add(V(x, y, z)).normalize(); const h = bvh.raycastFirst(ray, THREE.DoubleSide); if (!h || h.distance > 0.9) { hid = 0; break; } } }
    cut[i] = hid; spot.set(k0, hid); many += hid; }
  const left = []; for (let t = 0; t < K.length; t += 3) if (!(cut[K[t]] && cut[K[t + 1]] && cut[K[t + 2]])) left.push(K[t], K[t + 1], K[t + 2]); console.log('body under the coat, away:', (K.length - left.length) / 3, 'of', K.length / 3);
  prim.setIndices(d.createAccessor().setType('SCALAR').setArray(Uint32Array.from(left)).setBuffer(R.listBuffers()[0])); await d.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(`${C.out}/body.glb`, d);
}

if (C.coat) {
  const s = { waist: [0.3, 1.1], columns: 14, rows: 6, margin: 0.06, collar: 3.0, fine: 0.2, ...C.coat }, X = await open(s), p = V(), q = V(), nn = V();
  X.I = outside(X, s); finer(X, s.fine); const { P, m } = X, near = X.around();
  // out of the body, evenly: what sticks in is pushed, and its neighbours a little with it
  let most = 0; for (let r = 0; r < 6; r++) { const D = new Float32Array(m * 3); let stuck = 0; for (let i = 0; i < m; i++) { if (!near[i].length) continue; p.fromArray(P, i * 3); const [b, d] = nearest(p); if (d > 0.6) continue; nn.fromArray(dirs, b * 3); const out = q.copy(p).sub(V().fromArray(body, b * 3)).dot(nn); if (out < s.margin) { nn.multiplyScalar(s.margin - out).toArray(D, i * 3); stuck++; most = Math.max(most, s.margin - out); } }
    const F = D.slice(); even(near, F, 3, 12); for (let i = 0; i < m * 3; i++) P[i] += r < 5 ? F[i] * 1.6 : D[i]; console.log('round', r, 'inside', stuck, 'deepest', most.toFixed(2)); most = 0; }
  // the upper part takes the body's bones, evened out so that no fold tears
  const used = [...new Set(Array.from({ length: n0 * 4 }, (_, k) => (SW.getComponent(k >> 2, k & 3) > 0 ? SI.getComponent(k >> 2, k & 3) : 0)))], at = new Map(used.map((b, i) => [b, i])), wide = used.length, D = new Float32Array(m * wide);
  const hand = names.map((x) => /Hand|Thumb|Index|Mid|Ring|Pinky/.test(x)), ofHand = (i) => hand[SI.getComponent(i, 0)] && SW.getComponent(i, 0) > 0.3;
  for (let i = 0; i < m; i++) { const [b] = nearest(p.fromArray(P, i * 3), ofHand); for (let k = 0; k < 4; k++) D[i * wide + at.get(SI.getComponent(b, k))] += SW.getComponent(b, k); }
  even(near, D, wide, 40);
  // the skirt: lines from the waist down, spread round it from one front edge to the other
  const mid = (() => { let z = 0, c = 0; for (let i = 0; i < m; i++) if (P[i * 3 + 1] < s.waist[1] && P[i * 3 + 1] > s.waist[0]) { z += P[i * 3 + 2]; c++; } return z / c; })(), low = Array.from({ length: m }, (_, i) => P[i * 3 + 1]).reduce((a, b) => Math.min(a, b)), top = s.waist[0];
  const turnAt = (x, z) => { const a = Math.atan2(x, z - mid); return a < 0 ? a + 2 * Math.PI : a; }, turn = (i) => turnAt(P[i * 3], P[i * 3 + 2]); // 0 in front, on over her left side, the back, her right side
  const sleeve = (i) => used.some((b, k) => /arm|Clav/.test(names[b]) && D[i * wide + k] > 0.35), hem = low + 0.02, BANDS = 40, edge = Array.from({ length: BANDS }, () => [9, -9]), band = (y) => Math.max(0, Math.min(BANDS - 1, Math.floor((y - hem) / (s.waist[1] - hem) * BANDS)));
  for (let i = 0; i < m; i++) { const y = P[i * 3 + 1]; if (!near[i].length || y > s.waist[1] || sleeve(i)) continue; const a = turn(i), e = edge[band(y)]; e[0] = Math.min(e[0], a); e[1] = Math.max(e[1], a); }
  const edges = (y) => { const f = (y - hem) / (s.waist[1] - hem) * BANDS - 0.5, a = edge[Math.max(0, Math.min(BANDS - 1, Math.floor(f)))], b = edge[Math.max(0, Math.min(BANDS - 1, Math.floor(f) + 1))], k = Math.max(0, Math.min(1, f - Math.floor(f))); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  const acrossAt = (x, y, z) => { const [a, b] = edges(y); return Math.max(0, Math.min(1, (turnAt(x, z) - a) / (b - a))) * (s.columns - 1); }, across = (i, y) => acrossAt(P[i * 3], y, P[i * 3 + 2]), down = (y) => Math.max(0, Math.min(1, (top - y) / (top - hem))) * (s.rows - 1);
  const sum = Array.from({ length: s.columns }, () => Array.from({ length: s.rows }, () => [0, 0, 0, 0]));
  // each point of the net lies on the cloth: the middle of the surface round it, by area (not of its points: smooth cloth has few)
  const N = 6, tri = [V(), V(), V()], at3 = V(), cr = V(); for (let t = 0; t < X.I.length; t += 3) { const v = [0, 1, 2].map((k) => X.one[X.I[t + k]]); if (v.some(sleeve) || v.every((i) => P[i * 3 + 1] > top + 0.3)) continue; v.forEach((i, k) => tri[k].fromArray(P, i * 3)); const area = cr.copy(tri[1]).sub(tri[0]).cross(at3.copy(tri[2]).sub(tri[0])).length();
    for (let u = 0; u < N; u++) for (let w = 0; u + w < N; w++) { const g = (u + 1 / 3) / N, h = (w + 1 / 3) / N; at3.set(0, 0, 0).addScaledVector(tri[0], 1 - g - h).addScaledVector(tri[1], g).addScaledVector(tri[2], h);
      const c = acrossAt(at3.x, at3.y, at3.z), r = (top - at3.y) / (top - hem) * (s.rows - 1), a = Math.round(c), b = Math.round(r); if (b < 0 || b >= s.rows) continue; const e = area * (Math.max(0, 1 - 2 * Math.abs(c - a)) * Math.max(0, 1 - 2 * Math.abs(r - b)) + 1e-4), o = sum[a][b]; o[0] += at3.x * e; o[1] += at3.y * e; o[2] += at3.z * e; o[3] += e; } }
  const none = sum.flatMap((r, a) => r.map((t, b) => (t[3] > 0 ? '' : `${a}_${b}`))).filter(Boolean); if (none.length) throw new Error(`no cloth at ${none.join(' ')}: fewer columns or rows`);
  const rows = sum.map((r) => r.map((t, k) => { const at = [t[0] / t[3], top - (top - hem) * k / (s.rows - 1), t[2] / t[3]]; return round(at); })), first = names.length;
  console.log('skirt', 'edges at the hem', edges(hem).map((x) => (x * 180 / Math.PI).toFixed(0)).join(' to '), 'lines', rows.length);
  const W = Array.from({ length: m }, (_, i) => { const y = P[i * 3 + 1], own = used.map((b, k) => [b, D[i * wide + k]]).filter((x) => x[1] > 0.01), k = sleeve(i) ? 0 : 1 - smooth(...s.waist, y); if (k <= 0) return own;
    const c = across(i, y), r = down(y), a = Math.min(s.columns - 2, Math.floor(c)), b = Math.min(s.rows - 2, Math.floor(r)), u = c - a, v = r - b, B = (x, z) => first + x * s.rows + z; // between four points
    return [...(k < 1 ? own.sort((x, z) => z[1] - x[1]).slice(0, 2).map(([x, w]) => [x, w * (1 - k)]) : []), [B(a, b), (1 - u) * (1 - v) * k], [B(a + 1, b), u * (1 - v) * k], [B(a, b + 1), (1 - u) * v * k], [B(a + 1, b + 1), u * v * k]]; });
  if (C.body) await under(X, s);
  await write(X, W, { name: 'coat', on: 'Hip', ring: 'open', rows }, 'coat');
}

if (C.hair) {
  const s = { thick: 0.17, points: 9, ...C.hair }, X = await open(s), { P, m, I, one } = X, tex = X.p.getMaterial().getBaseColorTexture(), { data, info } = await sharp(Buffer.from(tex.getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true }), U = X.p.getAttribute('TEXCOORD_0').getArray();
  // the hair out of the dummy's head: what is dark or gold; of the dark, only the pieces that hang together (no eyebrows)
  const dark = new Uint8Array(I.length / 3); for (let t = 0; t < dark.length; t++) { let u = 0, v = 0; for (let k = 0; k < 3; k++) { u += U[I[t * 3 + k] * 2] / 3; v += U[I[t * 3 + k] * 2 + 1] / 3; } const o = (Math.min(info.height - 1, Math.floor((v % 1) * info.height)) * info.width + Math.min(info.width - 1, Math.floor((u % 1) * info.width))) * 3, y = Math.max(data[o], data[o + 1], data[o + 2]); const h = [0, 1, 2].map((k) => X.raw[I[t * 3 + k] * 3 + 1]).reduce((a, b) => a + b) / 3; dark[t] = y < 92 || h > (s.ring ?? 9) ? 1 : 0; }
  const up = Int32Array.from({ length: m }, (_, i) => i), head = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }; for (let t = 0; t < dark.length; t++) if (dark[t]) for (let k = 0; k < 2; k++) up[head(one[I[t * 3 + k]])] = head(one[I[t * 3 + k + 1]]);
  const size = new Map(); for (let t = 0; t < dark.length; t++) if (dark[t]) { const h = head(one[I[t * 3]]); size.set(h, (size.get(h) ?? 0) + 1); } const keep = dark.map((x, t) => (x && size.get(head(one[I[t * 3]])) > dark.length / 40 ? 1 : 0));
  // the ponytail: a line of points along its middle
  const line = s.line.map(([y, z]) => V(s.at[0], y * s.size[1] + s.at[1], z * s.size[2] + s.at[2])), far = [0]; for (let i = 1; i < line.length; i++) far.push(far[i - 1] + line[i].distanceTo(line[i - 1]));
  const on = (d) => { let i = 1; while (i < far.length - 1 && far[i] < d) i++; return V().lerpVectors(line[i - 1], line[i], (d - far[i - 1]) / (far[i] - far[i - 1])); }, L = far.at(-1), row = Array.from({ length: s.points }, (_, i) => round(on(L * i / (s.points - 1)).toArray())), first = names.length, H = names.indexOf('Head'), a = V(), b = V(), p = V();
  const W = Array.from({ length: m }, (_, i) => { p.fromArray(P, i * 3); let best = 9, d = 0; for (let k = 1; k < line.length; k++) { a.copy(line[k]).sub(line[k - 1]); const t = Math.max(0, Math.min(1, b.copy(p).sub(line[k - 1]).dot(a) / a.lengthSq())), e = b.copy(line[k - 1]).addScaledVector(a, t).distanceTo(p); if (e < best) { best = e; d = far[k - 1] + t * (far[k] - far[k - 1]); } }
    const f = d / L * (s.points - 1), k = Math.min(s.points - 2, Math.floor(f)), v = f - k, w = best > s.thick * s.size[2] * 1.6 ? 0 : smooth(0.02 * L, 0.12 * L, d); return [[H, 1 - w], [first + k, (1 - v) * w], [first + k + 1, v * w]]; });
  await write(X, W, { name: 'ponytail', on: 'Head', ring: false, rows: [row] }, 'hair', keep);
}
