// A stop behind cloth (docs/characters.md, "What swings"; Phex: "top engines must have some serious cloth movement routine which avoids
// such colissions in the first place"): every point of a coat knows the spot of skin beneath it at rest. In every pose the graphics
// chip puts both where the skeleton takes them; a point that has sunk nearer to the skin than it was at rest is pushed back out.
//   const stop = createStop(mesh, cloth)   mesh: the rigged body, cloth: a SkinnedMesh on the same skeleton, both at rest
//     .into(material)     that material does it from now on (any that skins the three.js way); returns it. cloth.userData.stop is the stop,
//                         so what draws the cloth in another material (green.js, tests/bleed.js) can ask for it too
//   opts.bars: [{ from, to, r, r2 }]   limbs as round bars (worn.js, BODY): what swings (from bone number `free` on) also stays out of these, at
//     every point of the cloth and not only at the swinging lines, or a bent thigh comes out between two of them
//     .shadow(material)   the same, and returns a material for the cloth's shadow (customDepthMaterial)
//     .count              how many points have a stop
import * as THREE from 'three';

export const STOP = {
  far: 0.7,          // world units (a character is 10 tall): cloth further off than this at rest hangs free
  near: 0.45, away: 1.1, // a point that has slid this far along the body no longer lies over its spot: the stop fades out between the two
  room: 0.02,        // cloth may come this near to the skin, or as near as it was at rest
  most: 0.8,         // never pushed further than this
  over: 0.9,         // most a bar pushes
  keep: 0.5,         // a bar lets cloth in half as deep as it lay at rest (0: her hips bulge, 1: a crouched thigh shows)
  grow: 1.12,        // the bars here against those of the swinging lines: a knee is thicker than its bar
  share: 1,          // how much of the way out a bar pushes: less than all keeps cloth with an inside of its own in its order, the lining under the leather
  smooth: 8,         // rounds of evening out which way is out of the body
};

export function createStop(mesh, cloth, opts = {}) {
  const S = { ...STOP, ...opts }, unit = mesh.matrixWorld.getMaxScaleOnAxis(), B = mesh.geometry, P = B.attributes.position, I = B.attributes.skinIndex, W = B.attributes.skinWeight, n = P.count, names = mesh.skeleton.bones.map((b) => b.name);
  // which way is out: the body's own directions have hard edges, so they are made anew and evened out
  const met = new Map(), one = new Uint32Array(n), first = []; for (let i = 0; i < n; i++) { const k = `${P.getX(i).toFixed(5)},${P.getY(i).toFixed(5)},${P.getZ(i).toFixed(5)}`; if (!met.has(k)) { met.set(k, first.length); first.push(i); } one[i] = met.get(k); }
  const m = first.length, N = new Float32Array(m * 3), idx = B.index?.array, T = idx ? idx.length : n, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), near = Array.from({ length: m }, () => new Set());
  for (let t = 0; t < T; t += 3) { const v = [0, 1, 2].map((k) => (idx ? idx[t + k] : t + k)); a.fromBufferAttribute(P, v[0]); b.fromBufferAttribute(P, v[1]).sub(a); c.fromBufferAttribute(P, v[2]).sub(a); b.cross(c); for (let k = 0; k < 3; k++) { const o = one[v[k]], q = one[v[(k + 1) % 3]]; N[o * 3] += b.x; N[o * 3 + 1] += b.y; N[o * 3 + 2] += b.z; near[o].add(q); near[q].add(o); } }
  const unify = () => { for (let i = 0; i < m; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) N[i * 3 + k] /= l; } }; unify();
  for (let r = 0; r < S.smooth; r++) { const was = N.slice(); for (let i = 0; i < m; i++) for (const j of near[i]) for (let k = 0; k < 3; k++) N[i * 3 + k] += was[j * 3 + k]; unify(); }
  // how much of a point goes with each arm: a sleeve has its stop on its own arm, never on the chest beside it
  const side = names.map((x) => (/^L_(Upperarm|Forearm|Hand|Elbow|Thumb|Index|Mid|Ring|Pinky)/.test(x) ? 1 : /^R_(Upperarm|Forearm|Hand|Elbow|Thumb|Index|Mid|Ring|Pinky)/.test(x) ? 2 : 0)), hand = names.map((x) => /Hand|Thumb|Index|Mid|Ring|Pinky|Head/.test(x));
  const arms = (J, V, i, out) => { out[0] = out[1] = 0; let h = 0; for (let k = 0; k < 4; k++) { const j = J.getComponent(i, k), w = V.getComponent(i, k); if (side[j]) out[side[j] - 1] += w; if (hand[j]) h += w; } return h; };
  const cell = 0.25 / unit, grid = new Map(), key = (x, y, z) => ((x + 512) * 1024 + y + 512) * 1024 + z + 512, at = (v) => Math.floor(v / cell), bodyArm = new Float32Array(m * 2), pair = [0, 0];
  first.forEach((i, o) => { const h = arms(I, W, i, pair); bodyArm.set(pair, o * 2); if (h > 0.3) return; const k = key(at(P.getX(i)), at(P.getY(i)), at(P.getZ(i))); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(o); });
  const G = cloth.geometry, C = G.attributes.position, CI = G.attributes.skinIndex, CW = G.attributes.skinWeight, q = C.count, spot = new Float32Array(q * 3), out = new Float32Array(q * 4), J = new Uint16Array(q * 4), w4 = new Float32Array(q * 4), far = S.far / unit, free = S.free ?? Infinity; let count = 0;
  for (let i = 0; i < q; i++) {
    const x = C.getX(i), y = C.getY(i), z = C.getZ(i), cx = at(x), cy = at(y), cz = at(z); arms(CI, CW, i, pair); let best = -1, bd = far * far; const R = Math.ceil(far / cell);
    for (let r = 0; r <= R && !(best >= 0 && Math.sqrt(bd) < (r - 1) * cell); r++) for (let d = -r; d <= r; d++) for (let e = -r; e <= r; e++) for (let f = -r; f <= r; f++) { if (Math.max(Math.abs(d), Math.abs(e), Math.abs(f)) !== r) continue; const L = grid.get(key(cx + d, cy + e, cz + f)); if (!L) continue;
      for (const o of L) { const v = first[o], l = (P.getX(v) - x) ** 2 + (P.getY(v) - y) ** 2 + (P.getZ(v) - z) ** 2; if (l < bd && Math.abs(bodyArm[o * 2] - pair[0]) < 0.5 && Math.abs(bodyArm[o * 2 + 1] - pair[1]) < 0.5) { bd = l; best = o; } } }
    // what hangs free has only the bars: spots of skin that part under it would tear its hem to rags
    if (best < 0) continue; let hung = 0; for (let k = 0; k < 4; k++) if (CI.getComponent(i, k) >= free) hung += CW.getComponent(i, k); if (hung > 0.95) continue; count++; const v = first[best], nx = N[best * 3], ny = N[best * 3 + 1], nz = N[best * 3 + 2];
    spot.set([P.getX(v), P.getY(v), P.getZ(v)], i * 3); out.set([nx, ny, nz, Math.min(S.room / unit, (x - P.getX(v)) * nx + (y - P.getY(v)) * ny + (z - P.getZ(v)) * nz)], i * 4);
    for (let k = 0; k < 4; k++) { J[i * 4 + k] = I.getComponent(v, k); w4[i * 4 + k] = W.getComponent(v, k) * (1 - hung); }
  }
  G.setAttribute('stopAt', new THREE.BufferAttribute(spot, 3)); G.setAttribute('stopOut', new THREE.BufferAttribute(out, 4)); G.setAttribute('stopIndex', new THREE.BufferAttribute(J, 4)); G.setAttribute('stopWeight', new THREE.BufferAttribute(w4, 4));
  // the bars at rest in the mesh's own space; how deep each point is in them at rest is how deep it may be
  const untie = mesh.bindMatrix.clone().invert(), turned = new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(mesh.getWorldQuaternion(new THREE.Quaternion()).invert()));
  const bars = (S.bars ?? []).slice(0, 4).map((x) => { const e = [x.from, x.to].map((k) => names.indexOf(k)), at = e.map((j) => { const p = new THREE.Vector3().setFromMatrixPosition(mesh.skeleton.boneInverses[j].clone().invert()).applyMatrix4(untie); return x.move ? p.add(new THREE.Vector3(...x.move).applyMatrix3(turned).divideScalar(unit)) : p; }); return { e, at, r: x.r * S.grow / unit, r2: x.r2 * S.grow / unit }; }), still = new Float32Array(q * 4); // from the skeleton as it was tied, so in any pose
  bars.forEach((x, k) => { const d = b.copy(x.at[1]).sub(x.at[0]).clone(), l2 = d.lengthSq(); for (let i = 0; i < q; i++) { a.fromBufferAttribute(C, i).sub(x.at[0]); const u = Math.max(0, Math.min(1, a.dot(d) / l2)); still[i * 4 + k] = S.keep * Math.max(0, x.r + (x.r2 - x.r) * u - a.addScaledVector(d, -u).length()); } });
  const trunk = new Float32Array(q); for (let i = 0; i < q; i++) { arms(CI, CW, i, pair); trunk[i] = Math.max(0, 1 - 1.5 * (pair[0] + pair[1])); } if (bars.length) G.setAttribute('stopTrunk', new THREE.BufferAttribute(trunk, 1));
  if (bars.length) G.setAttribute('stopStill', new THREE.BufferAttribute(still, 4));
  const f = (x) => (x / unit).toFixed(6), head = 'attribute vec3 stopAt; attribute vec4 stopOut, stopIndex, stopWeight;\n', body = `#include <skinning_vertex>
    float sw = stopWeight.x + stopWeight.y + stopWeight.z + stopWeight.w; // less than 1 where the cloth begins to hang
    if (sw > 0.0) {
      vec4 rest = bindMatrix * vec4(stopAt, 1.0); mat4 sm = getBoneMatrix(stopIndex.x) * stopWeight.x + getBoneMatrix(stopIndex.y) * stopWeight.y + getBoneMatrix(stopIndex.z) * stopWeight.z + getBoneMatrix(stopIndex.w) * stopWeight.w; sm /= sw; // one point and one way go through the matrices, never matrix by matrix: there are a hundred thousand corners
      vec3 so = normalize(mat3(bindMatrixInverse) * (mat3(sm) * (mat3(bindMatrix) * stopOut.xyz))), sd = transformed - (bindMatrixInverse * (sm * rest)).xyz; float sh = dot(sd, so), sl = length(sd - so * sh);
      transformed += so * sw * clamp(stopOut.w - sh, 0.0, ${f(S.most)}) * (1.0 - smoothstep(${f(S.near)}, ${f(S.away)}, sl)); }
    ${bars.length ? `float loose = stopTrunk;
    if (loose > 0.0) { vec3 more = vec3(0.0); ${bars.map((x, k) => `more += outOfBar(transformed + more, stopEnds[${k * 2}], stopEnds[${k * 2 + 1}], ${x.r.toFixed(6)}, ${x.r2.toFixed(6)}, stopStill[${k}]);`).join('\n      ')}
      float ml = length(more); if (ml > 0.0) transformed += more * min(1.0, ${f(S.over)} / ml) * loose; }` : ''}`;
  // where the bars' ends are now: the same for every corner, so worked out here, once a drawing. The shader did it for each of Ivan's 250 000 corners of cloth, 64 looks and 16 products of matrices apiece
  const ends = new Float32Array(Math.max(1, bars.length) * 6), M = new THREE.Matrix4(), p = new THREE.Vector3(), now = { get value() {
    const L = cloth.skeleton.boneMatrices; bars.forEach((x, k) => x.e.forEach((j, i) => { p.copy(x.at[i]).applyMatrix4(cloth.bindMatrix).applyMatrix4(M.fromArray(L, j * 16)).applyMatrix4(cloth.bindMatrixInverse).toArray(ends, k * 6 + i * 3); })); return ends; } };
  const stop = { count, ends: now, into(material) {
    const pars = bars.length ? `attribute vec4 stopStill; attribute float stopTrunk; uniform vec3 stopEnds[${bars.length * 2}];
    vec3 outOfBar(vec3 p, vec3 a, vec3 b, float r, float r2, float still) { vec3 d = b - a; float u = clamp(dot(p - a, d) / dot(d, d), 0.0, 1.0); vec3 o = p - a - d * u; float l = length(o); return l < 1e-6 ? vec3(0.0) : o / l * ${S.share.toFixed(2)} * max(0.0, mix(r, r2, u) - still - l); }\n` : '', was = material.onBeforeCompile, own = material.customProgramCacheKey; material.onBeforeCompile = function (s, r) { was?.call(this, s, r); if (bars.length) s.uniforms.stopEnds = now; s.vertexShader = head + pars + s.vertexShader.replace('#include <skinning_vertex>', body); }; material.customProgramCacheKey = function () { return `${own?.call(this) ?? ''}|stop${body}`; }; material.needsUpdate = true; return material;
  }, shadow(material) { stop.into(material); return stop.into(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: material.side })); } };
  cloth.userData.stop = stop; return stop;
}
