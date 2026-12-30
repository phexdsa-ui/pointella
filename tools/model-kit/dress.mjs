// A coat and a ponytail onto a character (docs/characters.md, "What swings"): two files that src/chars/worn.js puts on.
//
//   node dress.mjs <settings.json>
//
// Copy it beside a node_modules that has three, three-mesh-bvh, @gltf-transform/core, /extensions, /functions, meshoptimizer and sharp.
// settings: { rigged: 'x.glb', body: 'x-tex.glb' (rodin-character.mjs), out: folder, arm: degrees the arms are lifted to lie in the coat's sleeves,
//   low: down to where the body is drawn in under the coat (hip and upper thigh too: in a crouch they are thicker than the coat is wide)
//   coat: { file, faces: how many are left of a full model, at: [x, y, z], size: [x, y, z], waist: [free below, tied above], columns, rows (or lines, levels: where each is, 0 to 1, and rise: where it comes free higher up), slim: { hip, back, front, hem }: taken in, as shares of its width, margin, fine: the longest edge, holes: the longest rim that is closed, lining: { own: true, back: [r, g, b] } the coat's own, its back in the leather's colour where it comes through, lining: { colour: [r, g, b], quilt: how wide a stitched diamond is }: its inside, plum without; true: the model's own second layer stays; sleeves: see longer(); armhole: [thick, fade] of its sleeves, for a wide coat; neck: up to where the body is drawn in under it; slim.sleeves: above this height the arms are left alone; soft: how evenly it follows the body (rounds), tuck: how far it is drawn in before that, open: half as wide as it stands open in front, lining: true keeps the inner layer },
//   hair: { file, at, size, line: [[y, z], ...] the ponytail's middle from the ring down, in the file's own numbers, thick, points } }
//   locks: { file, at, size, faces, top: where it comes free of the head, hem, side: degrees from the front where it begins, columns, rows, hang: how it moves instead of HANGS.hair (worn.js), matt: [roughness, how dark]: takes off the shine } loose hair, instead of hair }
// Places are world units with the character ten tall, its middle at 0, facing +z.
// What the files hold: places at rest, in the rigged mesh's own space; JOINTS_0 counts in the list `bones` of the scene's extras; the
// part for addSwing (swing.js) is in extras.swing. A bone named <part>_<line>_<point> is one of that part's.
import { readFileSync, mkdirSync, statSync } from 'node:fs';
import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { meshopt, prune } from '@gltf-transform/functions'; import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer'; import sharp from 'sharp';

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
const C = JSON.parse(readFileSync(process.argv[2])), io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
mkdirSync(C.out, { recursive: true });
const smooth = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, V = (...a) => new THREE.Vector3(...a);

// the body: placed as build-textured.js places it, its arms lifted into the sleeves
const raw = readFileSync(C.rigged), G = new THREE.Group();
const gltf = await new Promise((yes, no) => new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), '', yes, no));
G.add(gltf.scene); gltf.scene.rotation.y = -Math.PI / 2; G.scale.setScalar(10); G.updateMatrixWorld(true);
let mesh; gltf.scene.traverse((o) => { if (o.isSkinnedMesh) mesh = o; });
if (!mesh.geometry.attributes.normal) mesh.geometry.computeVertexNormals(); // Tripo's rigged file has none
const bones = mesh.skeleton.bones, bone = (n) => bones.find((b) => b.name === n), names = bones.map((b) => b.name);
// the bones' pull on her trunk and arms evened out, for her and for the coat alike: they must go the same way when an arm comes up,
// or she comes through at the chest. Written to body-rigged.glb, which the page takes for this look (rigged.js looks). Hands and head stay
if (C.coat && C.even !== 0) {
  const { position: P, skinIndex: I, skinWeight: W } = mesh.geometry.attributes, n = P.count, met = new Map(), one = new Uint32Array(n), wide = bones.length;
  for (let i = 0; i < n; i++) { const k = `${P.getX(i).toFixed(5)},${P.getY(i).toFixed(5)},${P.getZ(i).toFixed(5)}`; if (!met.has(k)) met.set(k, met.size); one[i] = met.get(k); }
  const D = new Float32Array(met.size * wide), hold = new Uint8Array(met.size); for (let i = 0; i < n; i++) { D.fill(0, one[i] * wide, one[i] * wide + wide); for (let k = 0; k < 4; k++) { const b = I.getComponent(i, k), w = W.getComponent(i, k); D[one[i] * wide + b] += w; if (w > 0.05 && /Hand|Thumb|Index|Mid|Ring|Pinky|Head|Neck|Foot|Toe/.test(names[b])) hold[one[i]] = 1; } }
  const at = new Float32Array(met.size * 3), v = V(); for (let i = 0; i < n; i++) v.fromBufferAttribute(P, i).applyMatrix4(mesh.matrixWorld).toArray(at, one[i] * 3);
  // the automatic rig ties the side of her bust to the upper arm: what lies further from the arm's bone than the arm is thick goes to the spine
  const spine = names.indexOf('Spine02'), away = V(), arm = new THREE.Line3(), [thick, fade] = C.armpit ?? [0.42, 0.3]; let freed = 0; for (const S of ['L', 'R']) { const u = names.indexOf(`${S}_Upperarm`); bones[u].getWorldPosition(arm.start); bones[names.indexOf(`${S}_Forearm`)].getWorldPosition(arm.end);
    for (let i = 0; i < met.size; i++) { const w = D[i * wide + u]; if (!w) continue; v.fromArray(at, i * 3); const off = smooth(thick, thick + fade, arm.closestPointToPoint(v, true, away).distanceTo(v)); if (off > 0) { D[i * wide + u] -= w * off; D[i * wide + spine] += w * off; freed++; } } } console.log('freed from the arms', freed);
  even(joined(beside(met.size, one, mesh.geometry.index.array), at, 0.08), D, wide, C.even ?? 25, hold);
  const J = new Uint8Array(n * 4), w4 = new Float32Array(n * 4); for (let i = 0; i < n; i++) { const l = Array.from(D.subarray(one[i] * wide, one[i] * wide + wide), (w, b) => [b, w]).sort((x, y) => y[1] - x[1]).slice(0, 4), t = l.reduce((x, y) => x + y[1], 0); l.forEach(([b, w], k) => { J[i * 4 + k] = w > 0 ? b : 0; w4[i * 4 + k] = w / t; }); }
  mesh.geometry.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); mesh.geometry.setAttribute('skinWeight', new THREE.BufferAttribute(w4, 4));
  const d = await io.readBinary(new Uint8Array(raw)), R = d.getRoot(), p = R.listMeshes()[0].listPrimitives()[0], buf = R.listBuffers()[0], acc = (a) => d.createAccessor().setType('VEC4').setArray(a).setBuffer(buf);
  p.setAttribute('JOINTS_0', acc(J)); p.setAttribute('WEIGHTS_0', acc(w4)); await io.write(`${C.out}/body-rigged.glb`, d);
}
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

function even(near, D, wide, rounds, hold) { for (let r = 0; r < rounds; r++) { const N = D.slice(); for (let i = 0; i < near.length; i++) { const l = near[i]; if (!l.length || hold?.[i]) continue; for (let k = 0; k < wide; k++) { let s = 0; for (const j of l) s += D[j * wide + k]; N[i * wide + k] = 0.5 * D[i * wide + k] + 0.5 * s / l.length; } } D.set(N); } }

// Her suit is panels that only lie side by side: what is evened out in each alone opens their seams. Points this close are neighbours too
function joined(near, P, far) {
  const cells = new Map(), key = (a, b, c) => (a + 500) * 1e6 + (b + 500) * 1e3 + c + 500, at = (i) => [0, 1, 2].map((k) => Math.floor(P[i * 3 + k] / far));
  for (let i = 0; i < near.length; i++) if (near[i].length) { const k = key(...at(i)); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i); }
  return near.map((l, i) => { if (!l.length) return l; const own = new Set(l), c = at(i); let more = 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) for (const j of cells.get(key(c[0] + a, c[1] + b, c[2] + e)) ?? []) { if (more > 11) break; if (j === i || own.has(j) || Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]) > far) continue; own.add(j); more++; } return Uint32Array.from(own); });
}

function beside(m, one, I) { // each point's neighbours
  const near = Array.from({ length: m }, () => new Set()); for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = one[I[t + k]], b = one[I[t + (k + 1) % 3]]; if (a !== b) { near[a].add(b); near[b].add(a); } } return near.map((x) => Uint32Array.from(x));
}

async function open(s) { // a piece in the world
  const d = await io.read(s.file), p = d.getRoot().listMeshes()[0].listPrimitives()[0], A = p.getAttribute('POSITION').getArray(), n = A.length / 3, pos = new Float32Array(A.length);
  for (let i = 0; i < A.length; i++) pos[i] = A[i] * s.size[i % 3] + s.at[i % 3];
  const I = new Uint32Array(p.getIndices().getArray()), seen = new Map(), one = new Uint32Array(n); let m = 0; // points split by the texture are one
  for (let i = 0; i < n; i++) { const k = `${A[i * 3].toFixed(5)},${A[i * 3 + 1].toFixed(5)},${A[i * 3 + 2].toFixed(5)}`; if (!seen.has(k)) seen.set(k, m++); one[i] = seen.get(k); }
  const P = new Float32Array(m * 3); for (let i = 0; i < n; i++) P.set(pos.subarray(i * 3, i * 3 + 3), one[i] * 3);
  const X = { d, p, raw: A, I, one, m, P, around: () => beside(X.m, X.one, X.I) }; return X;
}

// A generated coat has a lining, a second skin close inside the first; pushed off the body it comes through. Only the outside stays (its
// inside is painted as the lining, worn.js; with `lining` both stay and only the wrong sheets go): what looks at the coat's own other side, or, on the trunk, in towards her, is lining
function outside({ P, I, one }, { collar, lining, open }) {
  const J = I.map((i) => one[i]), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P.slice(), 3)); g.setIndex(new THREE.BufferAttribute(J.slice(), 1));
  const bvh = new MeshBVH(g), a = V(), b = V(), c = V(), n = V(), ray = new THREE.Ray(), good = [], T = J.length / 3; let zs = 0, zn = 0; for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < 1.2) { zs += P[i + 2]; zn++; } const mid = zs / zn, far = new Map(), deck = (y) => Math.floor(y / 0.25); for (let i = 0; i < P.length; i += 3) if (Math.abs(P[i]) < 1) far.set(deck(P[i + 1]), Math.max(far.get(deck(P[i + 1])) ?? -9, P[i + 2]));
  const bad = new Uint8Array(T); for (let t = 0; t < T; t++) { a.fromArray(P, J[t * 3] * 3); b.fromArray(P, J[t * 3 + 1] * 3); c.fromArray(P, J[t * 3 + 2] * 3); n.copy(b).sub(a).cross(ray.direction.copy(c).sub(a)).normalize(); a.add(b).add(c).divideScalar(3); const deep = far.get(deck(a.y)) - a.z; if (a.y > collar) { if (Math.abs(a.x) < 0.7 && deep > 0.2 && a.z > mid - 0.25 && a.y < collar + 0.6) bad[t] = 1; continue; }
    if (lining) { bad[t] = Math.abs(a.x) < open && n.z > -0.3 && a.z > mid - 0.3 && deep > (a.y > 1.6 ? 0.2 : SHEET) ? 1 : 0; continue; }
    const arm = Math.abs(a.x) > 1.0 + Math.max(0, 1 - a.y) * 0.25 ? sleeve(a) : null; if (arm) { bad[t] = arm.dot(n) < -0.2 ? 1 : 0; continue; } // a sleeve: what faces its middle is lining
    ray.origin.copy(a).addScaledVector(n, 0.02); ray.direction.copy(n); const h = bvh.raycastFirst(ray, THREE.DoubleSide), out = Math.hypot(a.x, a.z - mid) || 1, faces = (n.x * a.x + n.z * (a.z - mid)) / out;
    bad[t] = (Math.abs(a.x) < open && n.z > -0.3 && a.z > mid - 0.3 && deep > (a.y > 1.6 ? 0.2 : SHEET)) /* a sheet across the open front */ || !(faces > 0.3 && (!h || h.distance > 0.3 || (a.y > 1 && Math.abs(h.point.x) > 1 && sleeve(h.point)) /* the sleeve beside it */)) && hidden(a, n) ? 1 : 0; }
  function sleeve(p) { // from the middle of the sleeve to p, or null
    let best = null, bd = 0.75; for (const S of p.x > 0 ? ['L'] : ['R']) for (const [f, to] of [['Upperarm', 'Forearm'], ['Forearm', 'Hand']]) { const u = V().setFromMatrixPosition(bone(`${S}_${f}`).matrixWorld), w = V().setFromMatrixPosition(bone(`${S}_${to}`).matrixWorld).sub(u), k = p.clone().sub(u).dot(w) / w.lengthSq(); if (k < 0 && f === 'Upperarm') continue; const o = p.clone().sub(u.addScaledVector(w, Math.max(0, Math.min(k, f === 'Forearm' ? 1.6 : 1)))), d = o.length(); if (d < bd) { bd = d; best = o.divideScalar(d || 1); } }
    return best;
  }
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
// Generated coats stand off the hips like a bustle: taken in from the waist down, to `hip` of its width and `back`, `front` of its depth at the
// hip, and to `hem` of both at the hem. The sleeves, out to the sides, stay
function slim(P, { from = 1.9, full = 0.6, till = -1.2, hip = 0.86, back = 0.78, front = 0.86, hem = 0.92, sleeves = -0.5 }) {
  let low = 9; for (let i = 1; i < P.length; i += 3) low = Math.min(low, P[i]);
  for (let i = 0; i < P.length; i += 3) { const y = P[i + 1], x = Math.abs(P[i]); if (y > from) continue; const own = y > sleeves ? 1 - smooth(1.36, 1.5, x) : 1, a = (1 - smooth(full, from, y)) * own, b = 1 - smooth(low, till, y), k = (at) => 1 + ((at + (hem - at) * b) - 1) * a; P[i] *= k(hip); P[i + 2] *= k(P[i + 2] < 0 ? back : front); }
}
// Sleeves made longer along the arm: { by: how much longer, from: [x, y] the shoulder, down: degrees they hang, thick }
function longer(P, { by, from, down, thick = 0.7 }) {
  const a = down * Math.PI / 180, c = Math.cos(a), d = -Math.sin(a);
  for (let i = 0; i < P.length; i += 3) { const e = Math.sign(P[i]), x = Math.abs(P[i]) - from[0], y = P[i + 1] - from[1], t = x * c + y * d, off = Math.abs(x * d - y * c); if (t <= 0) continue; const k = (by - 1) * t * (1 - smooth(thick, thick * 1.3, off)); P[i] += e * c * k; P[i + 1] += d * k; }
}
// Small holes, from the generator or where a bit of lining was all there was, are closed: a fan over each loop of open edges that is no
// longer than `most`, in the leather's colour at its rim (one point of the picture: the rim's own places in it may lie far apart)
function mend(X, most) {
  const { P, one } = X, I = [...X.I], next = new Map(), edges = new Map(), raw = new Map(); let shut = 0;
  for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = one[I[t + k]], b = one[I[t + (k + 1) % 3]]; edges.set(`${a},${b}`, [a, b]); raw.set(a, I[t + k]); }
  for (const [a, b] of edges.values()) if (!edges.has(`${b},${a}`)) { if (!next.has(b)) next.set(b, []); next.get(b).push(a); } // the hole goes round the other way
  const add = [], uvs = [], seen = new Set();
  for (const from of next.keys()) { if (seen.has(from)) continue; const loop = [from], at = new Map([[from, 0]]); let long = 0, i = from, ring = null;
    while (loop.length < 400) { const l = next.get(i); if (!l?.length) break; const j = l.find((x) => !seen.has(x)) ?? l[0]; long += Math.hypot(P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]); if (at.has(j)) { ring = loop.slice(at.get(j)); break; } if (long > most * 3) break; at.set(j, loop.length); loop.push(j); i = j; }
    if (!ring || ring.length < 3) continue; let round = 0; ring.forEach((a, k) => { const b = ring[(k + 1) % ring.length]; round += Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]); }); ring.forEach((x) => seen.add(x)); if (round > most) continue;
    add.push(ring); uvs.push(raw.get(ring[0])); shut++; }
  if (!shut) return; const Q = [...P], O = [...one], more = X.p.listSemantics().filter((k) => k !== 'POSITION').map((k) => { const A = X.p.getAttribute(k); return { k, A, wide: A.getElementSize(), a: [...A.getArray()] }; });
  const point = (spot, like) => { O.push(spot); for (const { a, wide } of more) for (let k = 0; k < wide; k++) a.push(a[like * wide + k]); return O.length - 1; };
  add.forEach((ring, r) => { const c = [0, 0, 0]; for (const a of ring) for (let k = 0; k < 3; k++) c[k] += P[a * 3 + k] / ring.length; const mid = Q.length / 3; Q.push(...c); const m = point(mid, uvs[r]), v = ring.map((a) => point(a, uvs[r])); v.forEach((a, k) => I.push(a, v[(k + 1) % v.length], m)); });
  const buf = X.d.getRoot().listBuffers()[0]; for (const { k, A, a } of more) X.p.setAttribute(k, X.d.createAccessor().setType(A.getType()).setArray(A.getArray().constructor.from(a)).setNormalized(A.getNormalized()).setBuffer(buf));
  Object.assign(X, { P: Float32Array.from(Q), one: Uint32Array.from(O), m: Q.length / 3, I: Uint32Array.from(I) }); console.log('holes closed:', shut);
}
// The full model made light, once its lining is off: made light before, the two layers cross and the lining shows through the leather
function light(X, faces) {
  const at = new Float32Array(X.one.length * 3); X.one.forEach((j, i) => at.set(X.P.subarray(j * 3, j * 3 + 3), i * 3));
  const [I, off] = MeshoptSimplifier.simplify(X.I, at, 3, faces * 3, 0.02, ['ErrorAbsolute']); console.log('light:', X.I.length / 3, 'to', I.length / 3, 'triangles, at most', off.toFixed(3), 'off'); X.I = I;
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

// a hole in the outer cloth shows the pale lining (under Nova's arms): there, `spot` = { x: [from, to] on both sides, y: [from, to], grey: how colourful cloth is at least, like: [u, v] }, the lining takes the coat's colour
async function patch(X, spot) {
  const { p, one, P } = X, T = p.getAttribute('TEXCOORD_0'), U = T.getArray(), n = one.length, { data, info } = await sharp(Buffer.from(p.getMaterial().getBaseColorTexture().getImage())).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const rgb = (u, v) => { const o = (Math.min(info.height - 1, Math.floor(((v % 1) + 1) % 1 * info.height)) * info.width + Math.min(info.width - 1, Math.floor(((u % 1) + 1) % 1 * info.width))) * 3; return [data[o], data[o + 1], data[o + 2]]; }, dull = (c) => Math.max(...c) - Math.min(...c) < spot.grey;
  // the colour of the cloth there: the middle one of what is not dull
  const inside = (i) => { const j = one[i], x = Math.abs(P[j * 3]), y = P[j * 3 + 1]; return x > spot.x[0] && x < spot.x[1] && y > spot.y[0] && y < spot.y[1]; };
  const cloth = []; for (let i = 0; i < n; i++) if (inside(i)) { const c = rgb(U[i * 2], U[i * 2 + 1]); if (!dull(c)) cloth.push([c[0] + c[1] + c[2], i]); } cloth.sort((a, b) => a[0] - b[0]); const like = cloth[Math.floor(cloth.length / 2)][1], add = [], I = X.I.slice(); let t3 = 0;
  for (let t = 0; t < I.length; t += 3) { const k = [I[t], I[t + 1], I[t + 2]]; if (!k.every(inside)) continue; const u = k.reduce((a, i) => a + U[i * 2], 0) / 3, v = k.reduce((a, i) => a + U[i * 2 + 1], 0) / 3; if (!dull(rgb(u, v))) continue; for (let q = 0; q < 3; q++) { I[t + q] = n + add.length; add.push(one[k[q]]); } t3++; }
  const uv = new Float32Array((n + add.length) * 2); uv.set(U); for (let i = n; i < n + add.length; i++) { uv[i * 2] = U[like * 2]; uv[i * 2 + 1] = U[like * 2 + 1]; }
  X.one = one.constructor.from([...one, ...add]); X.I = I; T.setArray(uv); console.log('lining coloured like the coat', t3, 'triangles, colour', rgb(U[like * 2], U[like * 2 + 1]));
}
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
  const own = swing.rows.flatMap((r, i) => r.map((_, k) => `${swing.name}_${i}_${k}`)), sc = R.listScenes()[0], me = R.listMeshes()[0]; for (const o of R.listNodes()) o.dispose(); sc.addChild(d.createNode(swing.name).setMesh(me)); sc.setExtras({ bones: [...names, ...own], swing, ...(C.coat?.lining && swing.name === 'coat' ? { lining: C.coat.lining === true ? 'own' : C.coat.lining } : {}) });
  p.getMaterial().setDoubleSided(true);
  await d.transform(prune({ keepAttributes: true, keepExtras: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeWeight: 8, quantizeNormal: 10 })); await io.write(`${C.out}/${name}.glb`, d);
  console.log(name, I.length / 3, 'triangles', own.length, 'swinging points', Math.round(statSync(`${C.out}/${name}.glb`).size / 1024), 'KB');
}
const round = (a) => a.map((x) => +x.toFixed(4));

// The trunk under the coat is drawn in a little, more the further from the coat's open edge, and cut out where nobody can look: it can't
// show through when an arm goes forward. Not the legs: a skirt flies up
async function under({ P, I, one }, s) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P.slice(), 3)); g.setIndex(new THREE.BufferAttribute(I.map((i) => one[i]), 1)); const bvh = new MeshBVH(g);
  const d = await io.read(C.body), R = d.getRoot(), prim = R.listMeshes()[0].listPrimitives()[0], A = prim.getAttribute('POSITION'), node = R.listNodes().find((o) => o.getMesh()), m = new THREE.Matrix4().fromArray(node.getWorldMatrix()), e = [], v = V(), dir = V(), ray = new THREE.Ray();
  const place = new THREE.Matrix4().makeRotationY(-Math.PI / 2).premultiply(new THREE.Matrix4().makeScale(10, 10, 10)).multiply(m), B = { d, p: prim, P: [], one: new Uint32Array(A.getCount()), m: 0, I: new Uint32Array(prim.getIndices().getArray()) }, met = new Map();
  for (let i = 0; i < A.getCount(); i++) { const k = A.getElement(i, e).join(); if (!met.has(k)) { met.set(k, met.size); B.P.push(...v.fromArray(e).applyMatrix4(place).toArray()); } B.one[i] = met.get(k); } B.m = met.size;
  finer(B, 0.12); const { P: rest, one: name, I: K, m: n } = B; // smooth leather is a few big triangles here too
  const flat = new Map(), k3 = (x, y, z) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`, home = new Float32Array(n0 * 3); for (let i = 0; i < n0; i++) { v.fromBufferAttribute(BP, i).applyMatrix4(mesh.matrixWorld).toArray(home, i * 3); const k = k3(v.x, v.y, v.z); if (!flat.has(k)) flat.set(k, []); flat.get(k).push(i); }
  const sides = new Map(), rim = new Map(); for (let t = 0; t < I.length; t += 3) for (let k = 0; k < 3; k++) { const a = one[I[t + k]], b = one[I[t + (k + 1) % 3]], e = a < b ? `${a},${b}` : `${b},${a}`; sides.set(e, (sides.get(e) ?? 0) + 1); }
  // the coat's true edges only: a slit in a fold is no opening
  const open = [...sides].filter(([, c]) => c === 1).map(([e]) => e.split(',').map(Number)), up = new Map(), head = (i) => { while (up.get(i) !== i) { up.set(i, up.get(up.get(i))); i = up.get(i); } return i; }, long = new Map(), span = ([a, b]) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2]);
  for (const e of open) for (const j of e) up.set(j, j); for (const [a, b] of open) up.set(head(a), head(b)); for (const e of open) long.set(head(e[0]), (long.get(head(e[0])) ?? 0) + span(e)); console.log('open edges', [...long.values()].sort((a, b) => b - a).slice(0, 8).map((x) => x.toFixed(1)).join(' '));
  for (const e of open) if (long.get(head(e[0])) > 6) for (const j of e) { const k = k3(P[j * 3], P[j * 3 + 1], P[j * 3 + 2]); if (!rim.has(k)) rim.set(k, []); rim.get(k).push(j); }
  const rimAt = (p) => { const out = [], c = [p.x, p.y, p.z].map((x) => Math.floor(x / CELL)); for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let q = -2; q <= 2; q++) out.push(...(rim.get(`${c[0] + a},${c[1] + b},${c[2] + q}`) ?? [])); return out; };
  const deep = new Float32Array(n), like = new Int32Array(n), back = place.clone().invert(), moved = new Float32Array(name.length * 3), q = V();
  for (let i = 0; i < n; i++) { v.fromArray(rest, i * 3); let best = -1, bd = 9; const c = [v.x, v.y, v.z].map((x) => Math.floor(x / CELL)); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let q = -1; q <= 1; q++) for (const j of flat.get(`${c[0] + a},${c[1] + b},${c[2] + q}`) ?? []) { const x = (home[j * 3] - v.x) ** 2 + (home[j * 3 + 1] - v.y) ** 2 + (home[j * 3 + 2] - v.z) ** 2; if (x < bd) { bd = x; best = j; } }
    let off = 0; if (best >= 0 && rest[i * 3 + 1] > s.low && rest[i * 3 + 1] < (s.neck ?? s.collar)) { dir.fromArray(dirs, best * 3); v.fromArray(body, best * 3); ray.origin.copy(v).addScaledVector(dir, -0.02); ray.direction.copy(dir); const h = bvh.raycastFirst(ray, THREE.DoubleSide); // cloth right over it, and how far off the cloth's open edge is
      if (h && h.distance < 0.7) { off = 0.6; for (const j of rimAt(h.point)) off = Math.min(off, Math.hypot(P[j * 3] - h.point.x, P[j * 3 + 1] - h.point.y, P[j * 3 + 2] - h.point.z)); off *= smooth(s.low, s.low + 1.6, rest[i * 3 + 1]) * (1 - smooth((s.neck ?? s.collar) - 0.4, s.neck ?? s.collar, rest[i * 3 + 1])); } }
    deep[i] = off; like[i] = best; }
  // evened out over her skin, or it would come out in spikes
  const near = joined(beside(n, name, K), rest, 0.05); even(near, deep, 1, 60);
  // inwards by her own surface, evened out: the light model's directions jump at every hard edge
  const way = new Float32Array(n * 3), a = V(), b = V(), c = V(); for (let t = 0; t < K.length; t += 3) { const f = [name[K[t]], name[K[t + 1]], name[K[t + 2]]]; a.fromArray(rest, f[0] * 3); b.fromArray(rest, f[1] * 3).sub(a); c.fromArray(rest, f[2] * 3).sub(a); b.cross(c); for (const o of f) { way[o * 3] += b.x; way[o * 3 + 1] += b.y; way[o * 3 + 2] += b.z; } }
  for (let i = 0; i < n; i++) a.fromArray(way, i * 3).normalize().toArray(way, i * 3); even(near, way, 3, 12);
  // her shape stays (the page ties her to the bones by it); how far each point is drawn in goes along as _TUCK, and the page moves it after the tying (src/chars/worn.js tuckIn)
  const tuck = new Float32Array(name.length * 3); for (let i = 0; i < name.length; i++) { const j = name[i], k = s.tuck * smooth(0, 0.3, deep[j]); if (k > 0.002) a.fromArray(way, j * 3).normalize().multiplyScalar(-k).toArray(tuck, i * 3); v.fromArray(rest, j * 3).applyMatrix4(back).toArray(moved, i * 3); }
  prim.setAttribute('POSITION', d.createAccessor().setType('VEC3').setArray(moved).setBuffer(R.listBuffers()[0])); prim.setAttribute('_TUCK', d.createAccessor().setType('VEC3').setArray(tuck).setBuffer(R.listBuffers()[0])); prim.setIndices(d.createAccessor().setType('SCALAR').setArray(Uint32Array.from(K)).setBuffer(R.listBuffers()[0])); await d.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' })); await io.write(`${C.out}/body.glb`, d);
}

if (C.coat) {
  const s = { waist: [0.75, 1.35], soft: 5, columns: 14, rows: 6, margin: 0.1, collar: 3.0, fine: 0.2, holes: 2.5, tuck: 0.2, low: -1.8, open: 0.52, lining: false, ...C.coat }, X = await open(s), p = V(), q = V(), nn = V();
  if (s.slim) slim(X.P, s.slim); if (s.sleeves) longer(X.P, s.sleeves); X.I = outside(X, s); mend(X, s.holes); if (s.faces) light(X, s.faces); finer(X, s.fine); const { P, m } = X, near = X.around();
  // out of the body, evenly: what sticks in is pushed, and its neighbours a little with it
  // the coat has two layers, the leather and its lining: what moves one moves the other as far, or the lining would come through. So the
  // push is a field in the room (a net of BOX wide cells: the furthest push asked for near there, evened out), not a push for each point
  const BOX = 0.12, id = (a, b, c) => (a + 100) * 40000 + (b + 100) * 200 + c + 100, around6 = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  for (let r = 0; r < 8; r++) {
    let F = new Map(), stuck = 0, most = 0; const cell = (i) => [0, 1, 2].map((k) => Math.floor(P[i * 3 + k] / BOX)), used = new Map();
    for (let i = 0; i < m; i++) { if (!near[i].length) continue; const c = cell(i), k = id(...c); if (!used.has(k)) used.set(k, c); p.fromArray(P, i * 3); const [b, d] = nearest(p); if (d > 0.6) continue; nn.fromArray(dirs, b * 3); const out = q.copy(p).sub(V().fromArray(body, b * 3)).dot(nn); if (out >= s.margin) continue;
      stuck++; const w = s.margin - out; most = Math.max(most, w); const o = F.get(k); if (!o || Math.hypot(...o.v) < w) F.set(k, { c, v: nn.multiplyScalar(w).toArray() }); }
    if (!stuck) break;
    for (let g = 0; g < 3; g++) { const N = new Map(F); for (const { c, v } of F.values()) for (const e of around6) { const t = c.map((x, k) => x + e[k]), k = id(...t), o = N.get(k), w = v.map((x) => x * 0.8); if (!F.has(k) && (!o || Math.hypot(...o.v) < Math.hypot(...w))) N.set(k, { c: t, v: w }); } F = N; } // out to the other layer
    for (let g = 0; g < 2; g++) { const N = new Map(); for (const [k, { c, v }] of F) { const t = v.map((x) => x * 2); let n = 2; for (const e of around6) { const o = F.get(id(...c.map((x, j) => x + e[j]))); n++; if (o) for (let j = 0; j < 3; j++) t[j] += o.v[j]; } N.set(k, { c, v: t.map((x) => x / n) }); } F = N; }
    for (let i = 0; i < m; i++) { if (!near[i].length) continue; const f = [0, 1, 2].map((k) => P[i * 3 + k] / BOX - 0.5), a = f.map(Math.floor), u = f.map((x, k) => x - a[k]), t = [0, 0, 0]; // between the eight cells round it
      for (let e = 0; e < 8; e++) { const o = F.get(id(a[0] + (e & 1), a[1] + (e >> 1 & 1), a[2] + (e >> 2))); if (!o) continue; const w = (e & 1 ? u[0] : 1 - u[0]) * (e >> 1 & 1 ? u[1] : 1 - u[1]) * (e >> 2 ? u[2] : 1 - u[2]); for (let k = 0; k < 3; k++) t[k] += o.v[k] * w; } for (let k = 0; k < 3; k++) P[i * 3 + k] += t[k]; }
    console.log('round', r, 'inside', stuck, 'deepest', most.toFixed(2));
  }
  for (let i = 0; i < m; i++) { if (!near[i].length) continue; p.fromArray(P, i * 3); const [b, d] = nearest(p); if (d > 0.6) continue; nn.fromArray(dirs, b * 3); const out = q.copy(p).sub(V().fromArray(body, b * 3)).dot(nn); if (out < s.margin * 0.6) p.addScaledVector(nn, s.margin * 0.6 - out).toArray(P, i * 3); } // what little is left, straight out
  // the upper part takes the body's bones, evened out so that no fold tears
  const used = [...new Set(Array.from({ length: n0 * 4 }, (_, k) => (SW.getComponent(k >> 2, k & 3) > 0 ? SI.getComponent(k >> 2, k & 3) : 0)))], at = new Map(used.map((b, i) => [b, i])), wide = used.length, D = new Float32Array(m * wide);
  const hand = names.map((x) => /Hand|Thumb|Index|Mid|Ring|Pinky/.test(x)), ofHand = (i) => hand[SI.getComponent(i, 0)] && SW.getComponent(i, 0) > 0.3;
  for (let i = 0; i < m; i++) { const [b] = nearest(p.fromArray(P, i * 3), ofHand); for (let k = 0; k < 4; k++) D[i * wide + at.get(SI.getComponent(b, k))] += SW.getComponent(b, k); }
  // a wide coat's side lies nearer to the arm than to the trunk: what is further from the arm than a sleeve is thick goes to the spine, or it fans out when the arm comes up
  if (s.armhole) { const [thick, fade] = s.armhole, l = new THREE.Line3(), h = V(), on = (n) => at.get(names.indexOf(n)), spine = on('Spine02'), low = on('Spine01') ?? spine, chest = bone('Spine02').getWorldPosition(V()).y; let n = 0;
    for (let i = 0; i < m; i++) { p.fromArray(P, i * 3); let d = 9; const S = p.x > 0 ? 'L' : 'R'; for (const [f, t] of [['Upperarm', 'Forearm'], ['Forearm', 'Hand']]) { bone(`${S}_${f}`).getWorldPosition(l.start); bone(`${S}_${t}`).getWorldPosition(l.end); d = Math.min(d, l.closestPointToPoint(p, true, h).distanceTo(p)); }
      const off = smooth(thick, thick + fade, d) * (1 - smooth(0.75, 1, Math.abs(p.x) / Math.abs(bone(`${S}_Forearm`).getWorldPosition(h).x))); if (!off) continue; /* never a cuff */ let w = 0; used.forEach((b, k) => { if (/arm|Elbow|Hand/.test(names[b])) { const o = D[i * wide + k] * off; D[i * wide + k] -= o; w += o; } }); if (w) { D[i * wide + (p.y > chest ? spine : low)] += w; n++; } } console.log('cloth freed from the arms', n); }
  even(near, D, wide, s.soft);
  // the skirt: lines from the waist down, spread round it from one front edge to the other
  const mid = (() => { let z = 0, c = 0; for (let i = 0; i < m; i++) if (P[i * 3 + 1] < s.waist[1] && P[i * 3 + 1] > s.waist[0]) { z += P[i * 3 + 2]; c++; } return z / c; })(), low = Array.from({ length: m }, (_, i) => P[i * 3 + 1]).reduce((a, b) => Math.min(a, b)), top = s.waist[0];
  // where the coat comes free of the body, higher up on some lines (`rise`: [share across, how much higher] ...): a front that folds from above the belt
  const riseAt = (u) => { const l = s.rise; if (!l) return 0; let i = 0; while (i < l.length - 2 && u >= l[i + 1][0]) i++; return l[i][1] + (l[i + 1][1] - l[i][1]) * smooth(l[i][0], l[i + 1][0], u); }, high = s.waist[1] + Math.max(0, ...(s.rise ?? []).map((x) => x[1]));
  const turnAt = (x, z) => { const a = Math.atan2(x, z - mid); return a < 0 ? a + 2 * Math.PI : a; }, turn = (i) => turnAt(P[i * 3], P[i * 3 + 2]); // 0 in front, on over her left side, the back, her right side
  const sleeve = (i) => used.some((b, k) => /arm|Clav/.test(names[b]) && D[i * wide + k] > 0.35), hem = low + 0.02, BANDS = 40, edge = Array.from({ length: BANDS }, () => [9, -9]), band = (y) => Math.max(0, Math.min(BANDS - 1, Math.floor((y - hem) / (high - hem) * BANDS)));
  for (let i = 0; i < m; i++) { const y = P[i * 3 + 1]; if (!near[i].length || y > high || sleeve(i)) continue; const a = turn(i), e = edge[band(y)]; e[0] = Math.min(e[0], a); e[1] = Math.max(e[1], a); }
  const edges = (y) => { const f = (y - hem) / (high - hem) * BANDS - 0.5, a = edge[Math.max(0, Math.min(BANDS - 1, Math.floor(f)))], b = edge[Math.max(0, Math.min(BANDS - 1, Math.floor(f) + 1))], k = Math.max(0, Math.min(1, f - Math.floor(f))); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]; };
  // where the lines and the rows are, as shares (0 to 1): even, or as given (`lines`, `levels`: closer together where it has to fold)
  const evenly = (n) => Array.from({ length: n }, (_, i) => i / (n - 1)), lines = s.lines ?? evenly(s.columns), levels = s.levels ?? evenly(s.rows); s.columns = lines.length; s.rows = levels.length;
  const among = (list, v) => { v = Math.max(0, Math.min(1, v)); let i = 0; while (i < list.length - 2 && v >= list[i + 1]) i++; return i + (v - list[i]) / (list[i + 1] - list[i]); };
  const shareAt = (x, y, z) => { const [a, b] = edges(y); return Math.max(0, Math.min(1, (turnAt(x, z) - a) / (b - a))); }, share = (i) => shareAt(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), across = (i) => among(lines, share(i)), down = (y, up) => among(levels, (top + up - y) / (top + up - hem));
  const sum = Array.from({ length: s.columns }, () => Array.from({ length: s.rows }, () => [0, 0, 0, 0]));
  // each point of the net lies on the cloth: the middle of the surface round it, by area (not of its points: smooth cloth has few)
  const N = 6, tri = [V(), V(), V()], at3 = V(), cr = V(); for (let t = 0; t < X.I.length; t += 3) { const v = [0, 1, 2].map((k) => X.one[X.I[t + k]]); if (v.some(sleeve) || v.every((i) => P[i * 3 + 1] > top + 0.3 + high - s.waist[1])) continue; v.forEach((i, k) => tri[k].fromArray(P, i * 3)); const area = cr.copy(tri[1]).sub(tri[0]).cross(at3.copy(tri[2]).sub(tri[0])).length();
    for (let u = 0; u < N; u++) for (let w = 0; u + w < N; w++) { const g = (u + 1 / 3) / N, h = (w + 1 / 3) / N; at3.set(0, 0, 0).addScaledVector(tri[0], 1 - g - h).addScaledVector(tri[1], g).addScaledVector(tri[2], h);
      const u0 = shareAt(at3.x, at3.y, at3.z), up = riseAt(u0), c = among(lines, u0), r = at3.y > top + up ? (top + up - at3.y) / (top - hem) * (s.rows - 1) : down(at3.y, up), a = Math.round(c), b = Math.round(r); if (b < 0 || b >= s.rows) continue; const e = area * (Math.max(0, 1 - 2 * Math.abs(c - a)) * Math.max(0, 1 - 2 * Math.abs(r - b)) + 1e-4), o = sum[a][b]; o[0] += at3.x * e; o[1] += at3.y * e; o[2] += at3.z * e; o[3] += e; } }
  const none = sum.flatMap((r, a) => r.map((t, b) => (t[3] > 0 ? '' : `${a}_${b}`))).filter(Boolean); if (none.length) throw new Error(`no cloth at ${none.join(' ')}: fewer columns or rows`);
  const trunk = ['Hip', 'Waist', 'Spine01'].map((name) => ({ name, y: bone(name).getWorldPosition(V()).y })), tops = lines.map((u) => top + riseAt(u)), rows = sum.map((r, n) => r.map((t, k) => { const at = [t[0] / t[3], tops[n] - (tops[n] - hem) * levels[k], t[2] / t[3]]; return round(at); })), first = names.length;
  console.log('skirt', 'edges at the hem', edges(hem).map((x) => (x * 180 / Math.PI).toFixed(0)).join(' to '), 'lines', rows.length);
  // at most three bones of the body, and the fourth goes out gently: a bone that drops out from one point to the next tears the cloth. Between
  // the trunk and the skirt it goes over to the skirt's top row, which hangs on the hip and gives way to a thigh (swing.js)
  const few = (i) => { const l = used.map((b, k) => [b, D[i * wide + k]]).sort((x, z) => z[1] - x[1]), off = l[3]?.[1] ?? 0, t = l.slice(0, 3).reduce((x, z) => x + z[1] - off, 0) || 1; return l.slice(0, 3).map(([b, w]) => [b, (w - off) / t]); };
  const W = Array.from({ length: m }, (_, i) => { const y = P[i * 3 + 1], own = few(i), up = y > hem ? riseAt(share(i)) : 0, k = sleeve(i) ? 0 : 1 - smooth(s.waist[0] + up, s.waist[1] + up, y); if (k <= 0) return own;
    if (y >= top + up) { const e = new Map(own.map(([b, w]) => [b, w * (1 - k)])); const c = across(i), a = Math.min(s.columns - 2, Math.floor(c)), u = c - a; e.set(first + a * s.rows, k * (1 - u)); e.set(first + (a + 1) * s.rows, k * u);
      const l = [...e].sort((x, z) => z[1] - x[1]), off = l[4]?.[1] ?? 0, t = l.slice(0, 4).reduce((x, z) => x + z[1] - off, 0) || 1; return l.slice(0, 4).map(([b, w]) => [b, (w - off) / t]); }
    const c = across(i), r = down(y, up), a = Math.min(s.columns - 2, Math.floor(c)), b = Math.min(s.rows - 2, Math.floor(r)), u = c - a, v = r - b, B = (x, z) => first + x * s.rows + z; // between four points
    return [[B(a, b), (1 - u) * (1 - v)], [B(a + 1, b), u * (1 - v)], [B(a, b + 1), (1 - u) * v], [B(a + 1, b + 1), u * v]]; });
  if (C.body) await under(X, s);
  if (s.patch) await patch(X, { grey: 40, ...s.patch });
  await write(X, W, { name: 'coat', on: s.rise ? tops.map((y) => trunk.filter((t) => t.y <= Math.max(y, trunk[0].y)).at(-1).name) : 'Hip', ring: 'open', rows, ...(s.levels ? { deep: levels.map((x) => +(x * 6).toFixed(2)) } : {}) }, 'coat');
}

// Loose hair round the head (curls, long hair): a net open in front that hangs on the head from `top` down
if (C.locks) {
  const s = { columns: 9, rows: 4, top: 4.2, side: 45, mid: 0, faces: 60000, fine: 0.12, ...C.locks }, X = await open(s); if (s.faces) light(X, s.faces); finer(X, s.fine);
  const { P, m } = X, from = s.side * Math.PI / 180, span = 2 * Math.PI - 2 * from, low = Array.from({ length: m }, (_, i) => P[i * 3 + 1]).reduce((a, b) => Math.min(a, b)), hem = s.hem ?? low, first = names.length, H = names.indexOf('Head');
  const across = (i) => { let a = Math.atan2(P[i * 3], P[i * 3 + 2] - s.mid); if (a < 0) a += 2 * Math.PI; return Math.max(0, Math.min(s.columns - 1.001, (a - from) / span * (s.columns - 1))); }, down = (i) => Math.max(0, Math.min(s.rows - 1.001, (s.top - P[i * 3 + 1]) / (s.top - hem) * (s.rows - 1)));
  const sum = Array.from({ length: s.columns }, () => Array.from({ length: s.rows }, () => [0, 0])); for (let i = 0; i < m; i++) { if (P[i * 3 + 1] > s.top + 0.3) continue; const o = sum[Math.round(across(i))][Math.round(down(i))]; o[0] += Math.hypot(P[i * 3], P[i * 3 + 2] - s.mid); o[1]++; }
  const rows = sum.map((r, c) => { const a = from + span * c / (s.columns - 1); let q = 0.8; return r.map((o, k) => { if (o[1] > 20) q = o[0] / o[1]; return round([Math.sin(a) * q, s.top - (s.top - hem) * k / (s.rows - 1), Math.cos(a) * q + s.mid]); }); });
  const W = Array.from({ length: m }, (_, i) => { if (P[i * 3 + 1] >= s.top) return [[H, 1]]; const f = across(i), g = down(i), c = Math.floor(f), r = Math.floor(g), u = f - c, v = g - r, at = (x, z) => first + x * s.rows + z; return [[at(c, r), (1 - u) * (1 - v)], [at(c + 1, r), u * (1 - v)], [at(c, r + 1), (1 - u) * v], [at(c + 1, r + 1), u * v]]; });
  if (s.matt) { const M = X.p.getMaterial(); M.setMetallicRoughnessTexture(null).setMetallicFactor(0).setRoughnessFactor(s.matt[0]).setBaseColorFactor([s.matt[1], s.matt[1], s.matt[1], 1]); } // black hair came as shiny as metal
  await write(X, W, { name: 'hair', on: 'Head', ring: 'open', rows, ...(s.hang ? { hang: s.hang } : {}) }, 'hair');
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
