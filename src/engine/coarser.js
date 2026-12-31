// A model in fewer triangles for when it is small in the picture (docs/engine.md, "Further away, fewer triangles"). No other file and no second model: its
// corners are joined up anew at load. Corners that lie in one cell of a grid become one, with the picture's place (uv) of their own, so no gap opens at a seam. The
// new corners and triangles stand behind the old ones in the same buffers, and a drawing takes its part of them. Under a cell a dot of the screen wide nobody
// sees it; triangles smaller than that only glitter.
//   const S = addSteps(mesh, [0.045, 0.1])     the cells' width in the world (as the mesh stands now), finest first. A mesh is done once, when its index is final
//     S.parts       [{ start, count }]: whole, then one for each cell
//     S.pick(n)     from here on it is drawn so (0: whole)        S.now
//     S.shadow = n  its shadow is drawn from that one, or a coarser one
//   thin(mesh, cell)           it keeps only the coarser one, before it is drawn for the first time: a phone that never gets the whole model
//   stepFor(cells, dots, most) which one will do when a unit of the world is `dots` dots of the screen wide; most: how many dots wide a cell may be (a phone: more, its dots are small)
import * as THREE from 'three';

export const stepFor = (cells, dots, most = 1.3) => { let n = 0; cells.forEach((c, i) => { if (c * dots <= most) n = i + 1; }); return n; };

const FINE = 128; // corners whose places on the picture lie further apart than this part of it stay two
export function joined(geo, cell) { // { place, own: for each new corner the old one its place comes from, and the one its uv comes from; index: three new corners each }
  const P = geo.attributes.position, U = geo.attributes.uv, I = geo.index, n = P.count, size = 1 << Math.ceil(Math.log2(n * 2)), mask = size - 1, spots = new Int32Array(size).fill(-1), heads = new Int32Array(size).fill(-1), nextSpot = new Int32Array(n), next = new Int32Array(n);
  const c = new Int32Array(n * 5), first = new Uint32Array(n), to = new Uint32Array(n), place = [], own = [], hash = (i, more) => { let h = Math.imul(c[i], 73856093) ^ Math.imul(c[i + 1], 19349663) ^ Math.imul(c[i + 2], 83492791); if (more) h ^= Math.imul(c[i + 3], 49979687) ^ Math.imul(c[i + 4], 67867979); h ^= h >>> 15; return h & mask; }, same = (a, b, k) => { for (let q = 0; q < k; q++) if (c[a + q] !== c[b + q]) return false; return true; };
  // the grid stands a little off 0: a model has many corners there, and two that ought to be one lay on both sides of a line
  for (let i = 0; i < n; i++) { const o = i * 5; c[o] = Math.floor(P.getX(i) / cell + 0.3713); c[o + 1] = Math.floor(P.getY(i) / cell + 0.3713); c[o + 2] = Math.floor(P.getZ(i) / cell + 0.3713); if (U) { c[o + 3] = Math.floor(U.getX(i) * FINE); c[o + 4] = Math.floor(U.getY(i) * FINE); }
    let h = hash(o, false), j = spots[h]; while (j >= 0 && !same(j * 5, o, 3)) j = nextSpot[j]; if (j < 0) { nextSpot[i] = spots[h]; spots[h] = j = i; } first[i] = j;
    h = hash(o, true); j = heads[h]; while (j >= 0 && !same(j * 5, o, 5)) j = next[j]; if (j < 0) { next[i] = heads[h]; heads[h] = i; to[i] = place.length; place.push(first[i]); own.push(i); } else to[i] = to[j]; }
  const m = I ? I.count : n, index = new Uint32Array(m); let k = 0; for (let i = 0; i < m; i += 3) { const a = I ? I.getX(i) : i, b = I ? I.getX(i + 1) : i + 1, d = I ? I.getX(i + 2) : i + 2; if (first[a] !== first[b] && first[b] !== first[d] && first[a] !== first[d]) { index[k++] = to[a]; index[k++] = to[b]; index[k++] = to[d]; } }
  return { place, own, index: index.subarray(0, k) };
}

export function addSteps(mesh, cells) {
  if (mesh.userData.steps) return mesh.userData.steps; const geo = mesh.geometry, n = geo.attributes.position.count, count = geo.index?.count ?? n; mesh.updateWorldMatrix(true, false);
  const unit = mesh.matrixWorld.getMaxScaleOnAxis(), L = cells.map((c) => joined(geo, c / unit)), sum = n + L.reduce((s, l) => s + l.place.length, 0), all = new (sum > 65535 ? Uint32Array : Uint16Array)(count + L.reduce((s, l) => s + l.index.length, 0)), parts = [{ start: 0, count }];
  for (let i = 0; i < count; i++) all[i] = geo.index ? geo.index.getX(i) : i; let at = count, base = n; for (const l of L) { for (let i = 0; i < l.index.length; i++) all[at + i] = l.index[i] + base; parts.push({ start: at, count: l.index.length }); at += l.index.length; base += l.place.length; }
  for (const [name, A] of Object.entries(geo.attributes)) { const w = A.itemSize, src = A.isInterleavedBufferAttribute ? null : A.array, out = new (A.isInterleavedBufferAttribute ? A.data.array : A.array).constructor(sum * w), from = (i, k) => (src ? src[i * w + k] : A.data.array[i * A.data.stride + A.offset + k]); if (src) out.set(src.subarray(0, n * w)); else for (let i = 0; i < n; i++) for (let k = 0; k < w; k++) out[i * w + k] = from(i, k);
    let o = n * w; for (const l of L) for (const i of name.startsWith('uv') ? l.own : l.place) for (let k = 0; k < w; k++) out[o++] = from(i, k); const B = new THREE.BufferAttribute(out, w, A.normalized); B.gpuType = A.gpuType; geo.setAttribute(name, B); }
  geo.setIndex(new THREE.BufferAttribute(all, 1));
  const S = mesh.userData.steps = { cells, parts, now: 0, shadow: 0, pick(k) { S.now = k; geo.setDrawRange(parts[k].start, parts[k].count); } }; S.pick(0);
  mesh.onBeforeShadow = () => { const p = parts[Math.max(S.now, S.shadow)]; geo.setDrawRange(p.start, p.count); }; mesh.onAfterShadow = () => S.pick(S.now); return S;
}

export function thin(mesh, cell) {
  mesh.updateWorldMatrix(true, false); const old = mesh.geometry, L = joined(old, cell / mesh.matrixWorld.getMaxScaleOnAxis()), geo = new THREE.BufferGeometry();
  for (const [name, A] of Object.entries(old.attributes)) { const w = A.itemSize, from = name.startsWith('uv') ? L.own : L.place, raw = A.isInterleavedBufferAttribute ? A.data.array : A.array, B = new THREE.BufferAttribute(new raw.constructor(from.length * w), w, A.normalized), at = (i, k) => (A.isInterleavedBufferAttribute ? raw[i * A.data.stride + A.offset + k] : raw[i * w + k]); let o = 0; for (const i of from) for (let k = 0; k < w; k++) B.array[o++] = at(i, k); B.gpuType = A.gpuType; geo.setAttribute(name, B); }
  geo.setIndex(new THREE.BufferAttribute(from16(L.index, L.place.length), 1)); geo.userData = old.userData; mesh.geometry = geo; old.dispose(); return geo;
}
const from16 = (index, n) => (n > 65535 ? new Uint32Array(index) : new Uint16Array(index));
