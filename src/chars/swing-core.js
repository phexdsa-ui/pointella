// Hair, straps and coats that swing (docs/characters.md, "What swings"): rows of points with weight that hang on a bone, are held
// together like cloth and pushed out of the body. Every point is a bone of the skeleton, so the graphics chip bends the model as
// always and a coat of 300 000 triangles costs no more than a sleeve.
//   addSwing(mesh, parts)     a rigged model at rest, before anything is tied to it: the bones. Returns its parts for createSwing
//     part { name, on: 'Head', rows: [[x, y, z], ...][], ring, stiff, drag, thick }   world places at rest
//       rows    hanging lines from the top down; the first point of each stays on the bone `on` (or on[i], one for each line)
//       deep    how far down each point of a line counts (0, 1, 2 ...), where the points are closer together in places: as if they were even
//       ring    false: lines on their own (a ponytail, straps); 'open': neighbours held together (a coat); 'closed': the last one to the first
//       stiff   0 a silk scarf ... 1 a board: how much it goes back to its own shape
//       drag    how much air it catches; thick: how far it stays off the body
//       over    the name of a part this one hangs outside of (a cape over a skirt), and gap: how far off it
//       open    0 to 1: how far from each other two lines stay that have one between them, as a share of rest: cloth that does not fold over
//       press   1 to 0: how much it withstands being pushed together lengthways. Leather at 1 was a board: a lifted thigh pushed its whole lower half
//               up and it stood out in a knob at the back. Less: it gathers a little instead
//       behind  [{ on: 'Head', z }, { on: 'Spine02', z }]: never in front of her. Two walls, each turning with its bone, z behind (-) or before it
//               at rest: the upper points stay behind the first, the lower ones behind the second, those between behind a mean of both
//   createSwing(mesh, parts, { body, floor })   body: [{ from: 'L_Thigh', to: 'L_Calf', r, r2, for, move, way }]: what it (or only the part `for`) can't go through;
//                             move: off its bones, way: on which side of it the cloth belongs, both as [x, y, z] at rest. .bars(list): other r, r2 and move from now on (bars.js)
//                             askAll: true: every point asks its limbs every time, also where none can be near: tests, the cloth must hang just the same
//     .step(dt, { wind })     after the pose, before the skin moves. wind: the air that goes by, world units a second [x, y, z]
//     .keep()  .rest(kept)    how it hangs now, seen from the hip, to hang so again later without a step (a film's cuts): { at, bones }
//     .hangs()  .hang(list)   the cloth's bones, each seen from the bone it hangs on, seven numbers each: read, or put there without working anything out
//     .copy()  .take(copy)    all there is to go on from here somewhere else, as plain data, and the swing made of it (twin): swing-far.js. Null while a hand holds it or a side is thrown back
//     .rest()                 hangs as at rest from here on (another move of another place, a jump in time). .rest(null, true): also forgets how it hung
//                             before, so that the same pose always gives the same picture (90 steps: for a jump somebody asked for, not for a cut)
//     .fit({ size, floor })   she stands in another world than the one she was made in: so many times as big as at first, on a floor at this height
//     .sweep(name, side, k, turn)   one side of a coat (-1 her right, 1 her left) is thrown back round her by k (0 to 1) of `turn` radians and stays
//                             there: the cloth goes there by itself, with its own weight. k 0 lets it fall
//     .grip(points)           a hand takes hold of some of them (from .at). Returns { k, at, points: [{ off }] }: k 0 to 1 how fast it holds, at: where the
//                             hand is, in the world, set before each step; off: each point's own small distance from it. .go(): never again
//     .stopper({ on, a, b, r, for })   one more thing it can't go through, at rest: a holster. on: its bone's name, a, b: its ends in the world,
//                             r: how thick (0: not there). Returns it: r can change, and limb (true: cloth goes round its outer side)
//     .points(name)           where a part's points are, for tests
import { barId } from './bars.js';

// a page takes these two from swing.js. A processor core of its own (swing-worker.js) has no import map to find three.js by, so it hands it in
export function makeSwing(THREE) {

const G = 56;                 // world units: a character is 10 tall, so this is 9.81 m/s2 for 1.75 m
const TICK = 1 / 120, MOST = 5; // a fixed small step; at most so many a frame (a slow phone gets slower cloth, no wild one)
const ROUNDS = 5, FAR = 2.5, MOST_GIVE = 0.8, THROUGH = 1.4;  // how often lengths are put right a step; a root that jumps further than this in a frame starts at rest

const va = new THREE.Vector3(), vd = new THREE.Vector3(), ve = new THREE.Vector3(), vf = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), ma = new THREE.Matrix4(), mb = new THREE.Matrix4();

function addSwing(mesh, parts) {
  if (mesh.userData.swing) return mesh.userData.swing;
  const old = mesh.skeleton, bones = [...old.bones], inverses = old.boneInverses.map((m) => m.clone()), by = Object.fromEntries(bones.map((b) => [b.name, b]));
  mesh.updateWorldMatrix(true, false); for (const b of bones) b.updateWorldMatrix(true, false);
  const made = parts.map((p) => {
    const lines = p.rows.map((row, r) => {
      const on = by[Array.isArray(p.on) ? p.on[r] : p.on], from = bones.indexOf(on);
      return { on, bones: row.map((at, i) => {
        const b = new THREE.Bone(); b.name = `${p.name}_${r}_${i}`; on.add(b); b.position.fromArray(at).applyMatrix4(ma.copy(on.matrixWorld).invert()); b.updateMatrixWorld(true);
        bones.push(b); inverses.push(new THREE.Matrix4().makeTranslation(-b.position.x, -b.position.y, -b.position.z).multiply(inverses[from])); return b; // turned as the bone it hangs on
      }), home: row.map(() => new THREE.Vector3()) };
    });
    for (const L of lines) L.bones.forEach((b, i) => L.home[i].copy(b.position));
    return { ring: false, stiff: 0.2, drag: 0.6, thick: 0.05, ...p, lines };
  });
  mesh.skeleton = new THREE.Skeleton(bones, inverses); old.dispose(); mesh.userData.swing = made;
  return made;
}

function createSwing(mesh, parts, { body = [], floor = null, askAll = false } = {}) {
  const floor0 = floor, by = Object.fromEntries(mesh.skeleton.bones.map((b) => [b.name, b])), P = [], links = [], all = [];
  const plain = parts.map(({ lines, rows, air, slip, ...p }) => ({ ...p, lines: lines.map((L) => ({ on: L.on.name, home: L.home.map((v) => v.toArray()) })) })), stops = []; // for a copy
  for (const p of parts) {
    for (const L of p.lines) { L.on.updateWorldMatrix(true, false); L.at0 = L.on.matrixWorld.clone(); }
    const at = p.lines.map((L, r) => L.bones.map((b, i) => { P.push({ p, L, i, deep: p.deep?.[i] ?? i, b, home: L.home[i], now: new THREE.Vector3(), was: new THREE.Vector3(), aim: new THREE.Vector3(), aim0: new THREE.Vector3(), aim1: new THREE.Vector3(), give: new THREE.Vector3(), need: new THREE.Vector3(), still: null, by: new THREE.Vector3(), pull: 0, soft: 0.1, top: 0, w: i ? 1 : 0 }); return P.at(-1); }));
    all.push({ p, at });
  }
  const spots = () => { for (const x of P) { x.aim1.copy(x.home).applyMatrix4(x.L.on.matrixWorld); if (x.away) x.out.copy(x.away).transformDirection(x.L.on.matrixWorld); } };
  spots();
  // for a coat that is thrown back: each point's place at rest, round the hip
  const turnAt = new THREE.Vector3().setFromMatrixPosition((by.Hip ?? mesh.skeleton.bones[0]).matrixWorld), swept = new Map();
  function sweep(name, side, k, turn = 1.1, soft = 0.1) { swept.set(name, { side, k, turn, soft }); } // soft: how hard it is pulled there
  function sweeps() { // where to, as an offset in the world: turned about her, most at the coat's front edge and not at all at the middle of the back
    for (const { p, at } of all) { const s = swept.get(p.name); at.forEach((row, n) => { for (const x of row) {
      x.by.set(0, 0, 0);
      if (!x.w || !s || s.k <= 0) continue; x.rest ??= x.home.clone().applyMatrix4(x.L.at0).sub(turnAt); const r = x.rest; if (r.x * s.side <= 0) continue;
      const w = Math.atan2(r.x * s.side, r.z), share = Math.max(0, 1 - w / Math.PI), low = Math.min(1, x.deep), a = s.turn * share * low * s.k * s.side, wide = 1 + share * low * (0.5 * s.k + 0.8 * Math.sin(Math.PI * Math.min(1, s.k))); // half way it flies out, over what she wears at her hip
      va.set((r.x * Math.cos(a) + r.z * Math.sin(a)) * wide, r.y + (x.i ? 0.38 + 0.08 * x.deep : 0) * share * s.k, (r.z * Math.cos(a) - r.x * Math.sin(a)) * wide).sub(r).applyQuaternion(qa.setFromRotationMatrix(ma.copy(x.L.on.matrixWorld).multiply(mb.copy(x.L.at0).invert()))); x.by.copy(va); x.pull = s.k; x.soft = s.soft; } }); }
  }
  const link = (a, b, soft, wide = false) => { if (a.w + b.w) links.push({ a, b, long: a.aim1.distanceTo(b.aim1), soft, wide }); };
  for (const { p, at } of all) at.forEach((row, r) => {
    row.forEach((x, i) => { if (i) { link(row[i - 1], x, 1); x.top = row[i - 1].top + row[i - 1].aim1.distanceTo(x.aim1); } if (i > 1) link(row[i - 2], x, p.behind ? 0.6 : 0.25); if (i > 2 && p.behind) link(row[i - 3], x, 0.3); }); // a ponytail bends, it doesn't curl up
    const next = at[r + 1] ?? (p.ring === 'closed' ? at[0] : null); if (!p.ring || !next) return;
    row.forEach((x, i) => { if (!next[i]) return; link(x, next[i], 0.7, true); if (i) { link(row[i - 1], next[i], 0.3); link(x, next[i - 1], 0.3); } }); // across, and slanted against shearing
  });
  let grown = 1; // how much bigger than it was built (fit)
  const solid = body.map((c) => ({ a: by[c.from], b: by[c.to], r: c.r, r2: c.r2 ?? c.r, for: c.for, limb: /Thigh|Calf/.test(c.from), off: c.off ? new THREE.Vector3(...c.off) : null, way: c.way ? new THREE.Vector3(...c.way).transformDirection((by.Spine02 ?? c.a ?? mesh.skeleton.bones[0]).matrixWorld.clone().invert()) : null, w: new THREE.Vector3(), a0: new THREE.Vector3(), a1: new THREE.Vector3(), b0: new THREE.Vector3(), b1: new THREE.Vector3(), A: new THREE.Vector3(), B: new THREE.Vector3(), id: barId(c) })).filter((c) => c.a && c.b);
  // move: a bar beside its bones, each end turned with its own
  const restTurn = new Map(solid.flatMap((c) => [c.a, c.b]).map((b) => [b, b.getWorldQuaternion(new THREE.Quaternion()).invert()])), shift = (c, move) => { c.ma = move ? new THREE.Vector3(...move).applyQuaternion(restTurn.get(c.a)) : null; c.mb = move ? new THREE.Vector3(...move).applyQuaternion(restTurn.get(c.b)) : null; };
  body.filter((c) => by[c.from] && by[c.to]).forEach((c, i) => { solid[i].turn0 = restTurn.get(solid[i].a); shift(solid[i], c.move); }); // turn0: into its first bone, as it stood at rest
  const limbs = () => { for (const c of solid) { if (c.way) c.w.copy(c.way).transformDirection(by.Spine02.matrixWorld); if (c.pa) { c.a1.copy(c.pa).applyMatrix4(c.a.matrixWorld); c.b1.copy(c.pb).applyMatrix4(c.a.matrixWorld); continue; } c.a1.setFromMatrixPosition(c.a.matrixWorld); c.b1.setFromMatrixPosition(c.b.matrixWorld); if (c.off) { c.a1.add(c.off); c.b1.add(c.off); } if (c.ma) { c.a1.add(vd.copy(c.ma).multiplyScalar(grown).applyQuaternion(c.a.getWorldQuaternion(qa))); c.b1.add(vd.copy(c.mb).multiplyScalar(grown).applyQuaternion(c.b.getWorldQuaternion(qa))); } } };
  // where the limbs are at rest, seen from the hip: the cloth starts round those and the limbs move into the pose, so no leg starts outside
  const hip = by.Hip ?? mesh.skeleton.bones[0]; limbs(); ma.copy(hip.matrixWorld).invert(); for (const c of solid) { c.ha = c.a1.clone().applyMatrix4(ma); c.hb = c.b1.clone().applyMatrix4(ma); }
  // which way is out of the coat, more to the side than to the front: an open coat goes round a leg, not over it
  for (const x of P) if (x.p.ring) { va.setFromMatrixPosition(hip.matrixWorld); x.away = x.aim1.clone().sub(va).multiply(vb.set(1, 0, 0.5)).normalize().applyQuaternion(x.L.on.getWorldQuaternion(qa).invert()); x.out = new THREE.Vector3(); }
  // a part worn over another one: each point is kept on the outer side of the other's nearest point (outer: straight away from the hip, as at rest)
  const overs = all.filter(({ p }) => p.over).map(({ p, at }) => ({ p, gap: p.gap ?? 0.2, mine: at.flat().filter((x) => x.w), under: (all.find((a) => a.p.name === p.over)?.at ?? []).flatMap((row) => [...[0.4, 0.8].map((up) => { const x = row[0], now = x.aim1.clone(); now.y += up; return { L: x.L, aim1: now.clone(), now, tied: now.clone().applyMatrix4(x.L.on.matrixWorld.clone().invert()) }; }), ...row]) })).filter((o) => o.under.length); // tied: its waistband, above its own points
  for (const o of overs) { const back = va.setFromMatrixPosition(hip.matrixWorld).z + 0.2, half = o.mine.every((x) => x.aim1.z < back + 0.4); if (half) o.under = o.under.filter((u) => u.aim1.z < back); } // a cape only meets the back of it
  for (const { under } of overs) for (const x of under) { va.setFromMatrixPosition(hip.matrixWorld); x.off = x.aim1.clone().sub(va).setY(0).normalize().applyQuaternion(x.L.on.getWorldQuaternion(qa).invert()); x.side = new THREE.Vector3(); }
  const near0 = new Float64Array(3 * Math.max(0, ...overs.map((o) => o.under.length)));
  function outside() {
    for (const { p, gap, mine, under } of overs) { for (const u of under) { u.side.copy(u.off).transformDirection(u.L.on.matrixWorld); if (u.tied) u.now.copy(u.tied).applyMatrix4(u.L.on.matrixWorld); }
      const m = under.length; for (let i = 0; i < m; i++) { const v = under[i].now; near0[i * 3] = v.x; near0[i * 3 + 1] = v.y; near0[i * 3 + 2] = v.z; }
      for (const x of mine) { const { x: ax, y: ay, z: az } = x.now; let at = -1, close = 1; for (let i = 0, q = 0; i < m; i++, q += 3) { const dx = near0[q] - ax, dy = near0[q + 1] - ay, dz = near0[q + 2] - az, d = dx * dx + dy * dy + dz * dz; if (d < close) { close = d; at = i; } } if (at < 0) continue; const best = under[at], deep = gap + p.thick - va.copy(x.now).sub(best.now).dot(best.side); if (deep > 0) { x.now.addScaledVector(best.side, Math.min(deep, 0.25)); x.was.addScaledVector(best.side, Math.min(deep, 0.25) * 0.8); } }
    }
  }
  // walls a part stays behind (`behind`): where each stands and which way is ahead, before and after this frame
  const V = () => new THREE.Vector3(), walls = all.filter(({ p }) => p.behind).map(({ p, at }) => ({ p, points: at.flatMap((row) => row.map((x) => ({ x, k: Math.max(0, Math.min(1, (x.i / (row.length - 1) - 0.3) / 0.35)) })).slice(1)),
    planes: p.behind.map(({ on, z }) => { const b = by[on], inv = b.matrixWorld.clone().invert(), at = V().setFromMatrixPosition(b.matrixWorld); at.z += z; return { b, at: at.applyMatrix4(inv), n: V().set(0, 0, 1).transformDirection(inv), o0: V(), o1: V(), n0: V(), n1: V(), O: V(), N: V() }; }) }));
  const calm = [0, 0, 0];
  const standWalls = () => { for (const w of walls) for (const q of w.planes) { q.o1.copy(q.at).applyMatrix4(q.b.matrixWorld); q.n1.copy(q.n).transformDirection(q.b.matrixWorld); } };
  function behind() {
    for (const { points, planes: [a, b] } of walls) for (const { x, k } of points) {
      ve.lerpVectors(a.N, b.N, k); const l = ve.length(); if (l < 0.2) continue; ve.divideScalar(l); vf.lerpVectors(a.O, b.O, k);
      const n = x.n, over = (vf.x - N[n]) * ve.x + (vf.y - N[n + 1]) * ve.y + (vf.z - N[n + 2]) * ve.z; if (over < 0) { N[n] += ve.x * over; N[n + 1] += ve.y * over; N[n + 2] += ve.z * over; W[n] += ve.x * (over * 0.8); W[n + 1] += ve.y * (over * 0.8); W[n + 2] += ve.z * (over * 0.8); } // it lies against the wall, it doesn't bounce
    }
  }
  // open: a strip between two lines never turns over (its inside showed as a gold patch in the leather): the lines on both sides of one stay this far apart
  for (const { p, at } of all) if (p.open) at.forEach((row, r) => { if (at[r + 2]) row.forEach((x, i) => { const y = at[r + 2][i]; if (y && x.w + y.w) links.push({ a: x, b: y, long: x.aim1.distanceTo(y.aim1) * p.open, soft: 0.5, least: true }); }); });
  const threads = links.filter((l) => l.a.p.ring && l.soft > 0.5);
  // the inner rounds work on plain numbers: where each point is (N) and was (W) in this step, three numbers each, and what holds two together. Ten thousand questions a step: as
  // vectors they were half of all a phone's processor did in a film (docs/engine.md, "What runs where")
  [...P, ...threads].forEach((x, i) => { if (i < P.length) x.n = i * 3; x.near = []; x.m = i * 4; }); // m: in S
  const S = new Float64Array((P.length + threads.length) * 4); // where it was when its limbs were looked up, and how far (squared) it can go from there without touching one: most never do, and are not asked again
  const N = new Float64Array(P.length * 3), W = new Float64Array(P.length * 3), free = P.filter((x) => x.w), ends = new Int32Array(links.length * 2), tie = new Float64Array(links.length * 4), firmness = new Float64Array(links.length); // tie: length, how hard, how much the first and the second give way
  const ties = () => links.forEach(({ a, b, long, soft, wide }, i) => { ends[i * 2] = a.n; ends[i * 2 + 1] = b.n; tie.set([long, soft, a.w, b.w], i * 4); firmness[i] = wide ? 1 : a.p.press ?? 1; }); ties();
  // thrown back and folded over, a coat is as firm as before: soft it would hang half open there
  let folded = -1; const pressing = () => { let k = 0; for (const s of swept.values()) k = Math.max(k, s.k); if (k === folded) return; folded = k; for (let i = 0; i < links.length; i++) firmness[i] = links[i].wide ? 1 : (links[i].a.p.press ?? 1) * (1 - k) + k; };
  const firm = links.findIndex((l) => l.least) < 0 ? links.length : links.findIndex((l) => l.least); // from here on they only push apart (`open`)
  let left = 0, fresh = true;

  function rest() { spots(); limbs(); standWalls(); for (const w of walls) for (const q of w.planes) { q.o0.copy(q.o1); q.n0.copy(q.n1); } for (const x of P) { x.now.copy(x.aim1); x.was.copy(x.aim1); x.aim0.copy(x.aim1); } for (const c of solid) { c.a0.copy(c.ha).applyMatrix4(hip.matrixWorld); c.b0.copy(c.hb).applyMatrix4(hip.matrixWorld); } fresh = false; left = 0; }

  // a hand that takes hold of some points: from here on they stand where it goes, each at its own small distance (`off`)
  let holds = [];
  function grip(points, k = 0) { const g = { points: points.map((x) => ({ x, off: new THREE.Vector3(), t0: new THREE.Vector3(), t1: new THREE.Vector3(), g: new THREE.Vector3() })), k, at: new THREE.Vector3(), on: false, go() { holds = holds.filter((o) => o !== g); } }; holds.push(g); return g; }
  const grabs = (s) => { for (const g of holds) if (g.k > 0) for (const o of g.points) o.g.lerpVectors(o.t0, o.t1, s); };
  const held = (rounds = false) => { for (const g of holds) if (g.k > 0) for (const o of g.points) { if (rounds) { const n = o.x.n; N[n] += (o.g.x - N[n]) * g.k; N[n + 1] += (o.g.y - N[n + 1]) * g.k; N[n + 2] += (o.g.z - N[n + 2]) * g.k; } else o.x.now.lerp(o.g, g.k); } };
  const reach = () => { for (const g of holds) for (const o of g.points) { if (g.on) o.t0.copy(o.t1); o.t1.copy(g.at).add(o.off); if (!g.on) o.t0.copy(o.t1); } for (const g of holds) g.on = g.k > 0; };

  // out of a limb: a capsule that may be thicker at one end. A coat knows its outer side (out): cloth that a fast leg has gone through is
  // brought back round on that side, or the leg would stay stuck through it. The further on the wrong side (wrong, 0 to 1), the more: with a hard
  // edge between the two sides it was thrown to and fro (Phex: "his skirt is flickering and jumping around like crazy"). True: moved, by vd
  // who is near enough to be asked at all in the next steps (REACH is further than anything goes in four): most limbs are not, and the question comes up ten times a step
  const REACH = 2, FOR = 4, B = 14; let T = new Float64Array(0); // T: the bars in this step: from [0..2], along [3..5], its length squared 6, thick 7, how much thicker at the end 8, kind 9 (0: a bar, 1: one with a side the cloth belongs on, 2: nothing), that side [10..12], how far it goes in this picture 13
  const table = () => { if (T.length !== solid.length * B) T = new Float64Array(solid.length * B); solid.forEach((c, i) => {
    const o = i * B, A = c.A, bx = c.B.x - A.x, by = c.B.y - A.y, bz = c.B.z - A.z, l2 = bx * bx + by * by + bz * bz; T[o] = A.x; T[o + 1] = A.y; T[o + 2] = A.z; T[o + 3] = bx; T[o + 4] = by; T[o + 5] = bz; T[o + 6] = l2; T[o + 7] = c.r; T[o + 8] = c.r2 - c.r; T[o + 9] = c.r ? 0 : 2; T[o + 13] = Math.sqrt(Math.max(c.a0.distanceToSquared(c.a1), c.b0.distanceToSquared(c.b1)));
    if (c.way && c.r) { ve.copy(c.w).addScaledVector(va.set(bx, by, bz), -c.w.dot(va) / l2); const e = ve.length(); if (e < 0.3) { T[o + 9] = 2; return; } ve.divideScalar(e); T[o + 9] = 1; T[o + 10] = ve.x; T[o + 11] = ve.y; T[o + 12] = ve.z; } }); }; // an arm and a cape: the cloth belongs behind the whole arm, also where the arm has already gone through
  const allFor = (p, list = []) => { list.length = 0; for (let i = 0; i < solid.length; i++) if (!solid[i].for || solid[i].for === p.name) list.push(i); return list; }, mine = new Map(parts.map((p) => [p, []]));
  const near = (x, y, z, p, all, list, m) => { list.length = 0; let safe = 1e3; for (let i = 0; i < all.length; i++) { const o = all[i] * B, kind = T[o + 9]; if (kind === 2) { if (T[o + 7]) safe = 0; continue; }
    const bx = T[o + 3], by = T[o + 4], bz = T[o + 5], px = x - T[o], py = y - T[o + 1], pz = z - T[o + 2], k = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / T[o + 6])), dx = px - bx * k, dy = py - by * k, dz = pz - bz * k, r = T[o + 7] + Math.max(0, T[o + 8]) + p.thick, d2 = dx * dx + dy * dy + dz * dz; if (kind === 0 && !(d2 < (r + REACH) * (r + REACH))) continue;
    list.push(all[i]); safe = Math.min(safe, Math.sqrt(d2) - (kind ? Math.sqrt(r * r + THROUGH * THROUGH) : r) - T[o + 13]); } S[m] = x; S[m + 1] = y; S[m + 2] = z; S[m + 3] = safe > 0.001 ? (safe - 0.001) ** 2 : 0; };
  const O = new Float64Array(3); // by how much, when clear() says true
  function clear(x, y, z, p, out, list, m = -1) {
    if (m >= 0 && !askAll) { const dx = x - S[m], dy = y - S[m + 1], dz = z - S[m + 2]; if (dx * dx + dy * dy + dz * dz < S[m + 3]) return false; }
    let hit = false, ox = 0, oy = 0, oz = 0; const thick = p.thick, slip = 1 - (p.slip ?? 0);
    for (let i = 0; i < list.length; i++) {
      const o = list[i] * B, kind = T[o + 9]; if (kind === 2) continue;
      const Ax = T[o], Ay = T[o + 1], Az = T[o + 2], bx = T[o + 3], by = T[o + 4], bz = T[o + 5], l2 = T[o + 6], px = x + ox - Ax, py = y + oy - Ay, pz = z + oz - Az, k = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / l2)), r = (T[o + 7] + T[o + 8] * k + thick) * slip;
      if (kind === 1) {
        const ex = T[o + 10], ey = T[o + 11], ez = T[o + 12], s0 = px * ex + py * ey + pz * ez, cx = px + bx * -k + ex * -s0, cy = py + by * -k + ey * -s0, cz = pz + bz * -k + ez * -s0, side = Math.sqrt(cx * cx + cy * cy + cz * cz); if (side >= r) continue;
        const to = Math.sqrt(r * r - side * side) - s0; if (to <= 0 || s0 < -THROUGH) continue; hit = true; const f = to * (s0 > 0 ? 1 : 0.3); ox += ex * f; oy += ey * f; oz += ez * f; continue;
      }
      const dx = px - bx * k, dy = py - by * k, dz = pz - bz * k; if (dx * dx + dy * dy + dz * dz > r * r * 1.0001) continue; // most are far off
      const cx = x + ox - (Ax + bx * k), cy = y + oy - (Ay + by * k), cz = z + oz - (Az + bz * k), d = Math.sqrt(cx * cx + cy * cy + cz * cz); if (d >= r || d < 1e-5) continue; hit = true; const f = (r - d) / d;
      if (out && solid[list[i]].limb) { const m = -(out.x * bx + out.y * by + out.z * bz) / l2, ex = out.x + bx * m, ey = out.y + by * m, ez = out.z + bz * m, l = Math.sqrt(ex * ex + ey * ey + ez * ez), wrong = l > 0.3 ? -(cx * ex + cy * ey + cz * ez) / d / l : 0;
        if (wrong > 0) { const g = f * (1 - wrong), h = 0.1 * wrong, q = r / l; ox = ox + cx * g + (ex * q - cx) * h; oy = oy + cy * g + (ey * q - cy) * h; oz = oz + cz * g + (ez * q - cz) * h; continue; } }
      ox += cx * f; oy += cy * f; oz += cz * f;
    }
    O[0] = ox; O[1] = oy; O[2] = oz; return hit;
  }
  function push(x) {
    const n = x.n; if (clear(N[n], N[n + 1], N[n + 2], x.p, x.p.ring && x.out, x.near, x.m)) for (let i = 0; i < 3; i++) { N[n + i] += O[i]; W[n + i] += (N[n + i] - W[n + i]) * 0.35; } // rubs a little
    if (floor !== null && N[n + 1] < floor + x.p.thick) { N[n + 1] = floor + x.p.thick; for (let i = 0; i < 3; i++) W[n + i] += (N[n + i] - W[n + i]) * 0.5; }
  }
  // the threads between the points too: a knee is no thicker than the net is wide
  function pushThread({ a, b, near, m: own }) {
    const m = a.n, n = b.n; if (!clear((N[m] + N[n]) * 0.5, (N[m + 1] + N[n + 1]) * 0.5, (N[m + 2] + N[n + 2]) * 0.5, a.p, a.out, near, own)) return; const k = 0.4 / (a.w + b.w), w = k * 0.7; // a gentle push: a full one made the cape jump beside an arm
    for (let i = 0; i < 3; i++) { if (a.w) { N[m + i] += O[i] * k; W[m + i] += O[i] * w; } if (b.w) { N[n + i] += O[i] * k; W[n + i] += O[i] * w; } }
  }

  function stopper({ on, a, b, r, for: who }) { // now: the pose it is given in (at rest)
    const q = by[on], inv = q.matrixWorld.clone().invert(), H = hip.matrixWorld.clone().invert(), v = () => new THREE.Vector3(), c = { a: q, b: q, pa: a.clone().applyMatrix4(inv), pb: b.clone().applyMatrix4(inv), ha: a.clone().applyMatrix4(H), hb: b.clone().applyMatrix4(H), r, for: who, limb: true, a0: a.clone(), a1: a.clone(), b0: b.clone(), b1: b.clone(), A: v(), B: v(), get r2() { return c.r; } };
    solid.push(c); stops.push({ c, on, a: a.toArray(), b: b.toArray(), for: who, at: [...q.matrixWorld.elements], hip: [...hip.matrixWorld.elements] }); return c;
  }
  // to hang anew takes 90 steps, too long for one picture between two rounds of a fight. How it hung is kept, seen from the hip, and where the limbs
  // stood then: from there it only takes the few steps in which they go to where they stand now
  let hung = null, given = null; // given: how it hung once before, kept by keep(): it is put there as it is, without a step
  const settle = (wind) => {
    rest(); if (given) { P.forEach((x, i) => { x.now.fromArray(given.at, i * 3).applyMatrix4(hip.matrixWorld); x.was.copy(x.now); }); given = null; return; }
    const H = hip.matrixWorld.clone(), to = H.clone().invert(), unit = H.getMaxScaleOnAxis(), now = solid.map((c) => [c.a1.clone().applyMatrix4(to), c.b1.clone().applyMatrix4(to)]);
    const far = hung?.limbs.length === now.length ? Math.max(...now.map(([a, b], i) => Math.max(a.distanceTo(hung.limbs[i][0]), b.distanceTo(hung.limbs[i][1])))) * unit : Infinity;
    if (far < 5) {
      P.forEach((x, i) => { x.now.copy(hung.at[i]).applyMatrix4(H); x.was.copy(x.now); }); solid.forEach((c, i) => { c.a0.copy(hung.limbs[i][0]).applyMatrix4(H); c.b0.copy(hung.limbs[i][1]).applyMatrix4(H); });
      const n = Math.min(10, Math.ceil(far * 3)); for (let i = 1; i <= n; i++) tick(i / n, wind);
    } else for (let i = 1; i <= 90; i++) tick(Math.min(1, i / 60), wind);
    hung = { limbs: now, at: P.map((x) => x.now.clone().applyMatrix4(to)) };
  };
  const done = () => { for (const x of P) x.aim0.copy(x.aim1); for (const c of solid) { c.a0.copy(c.a1); c.b0.copy(c.b1); } for (const w of walls) for (const q of w.planes) { q.o0.copy(q.o1); q.n0.copy(q.n1); } };

  // a coat's top row hangs on the hip, but a thigh that comes up in a crouch is thicker than the coat is wide there: the row gives way to it,
  // by as much more as it would have to than at rest, evened out with its neighbours
  const tops = all.filter(({ p }) => p.ring).map(({ at }) => at.map((row) => row[0]));
  function giveWay() {
    for (const row of tops) { const list = mine.get(row[0].p); for (const x of row) { x.need.set(0, 0, 0); if (clear(x.aim.x, x.aim.y, x.aim.z, x.p, x.out, list)) { vd.fromArray(O); const l = vd.length(); x.still ??= l; if (l > x.still) x.need.copy(vd).multiplyScalar(Math.min(MOST_GIVE, l - x.still) / l); } else x.still ??= 0; }
      for (let i = 0; i < row.length; i++) { const x = row[i], a = row[i - 1] ?? x, b = row[i + 1] ?? x; ve.copy(x.need).multiplyScalar(2).add(a.need).add(b.need).multiplyScalar(0.25); x.give.lerp(ve, 0.2); } }
  }

  let ticks = 0, asked = 0;
  function tick(s, wind) {
    ticks++;
    for (const c of solid) { c.A.lerpVectors(c.a0, c.a1, s); c.B.lerpVectors(c.b0, c.b1, s); } table(); for (const [p, list] of mine) allFor(p, list); for (const p of parts) p.air = 1 - Math.exp(-p.drag * 3 * TICK);
    for (const w of walls) for (const q of w.planes) { q.O.lerpVectors(q.o0, q.o1, s); q.N.lerpVectors(q.n0, q.n1, s); }
    for (const row of tops) for (const x of row) x.aim.lerpVectors(x.aim0, x.aim1, s);
    giveWay(); if (walls.length) { const n = walls[0].planes[1].N, k = Math.max(0, ve.fromArray(wind).dot(n)) * 0.8; calm[0] = wind[0] - n.x * k; calm[1] = wind[1] - n.y * k; calm[2] = wind[2] - n.z * k; } // running backwards, her head is in the way of the wind
    for (const x of P) {
      x.aim.lerpVectors(x.aim0, x.aim1, s); if (!x.w) { x.was.copy(x.now); x.now.copy(x.aim).add(x.give).add(x.by); continue; }
      const pulled = x.by.lengthSq() > 0; if (pulled) x.aim.add(x.by);
      va.copy(x.now).sub(x.was); x.was.copy(x.now); // how far it went in the last step
      const air = x.p.air; const w = x.p.behind ? calm : wind; va.x += (w[0] * TICK - va.x) * air; va.y += (w[1] * TICK - va.y) * air; va.z += (w[2] * TICK - va.z) * air;
      x.now.add(va); x.now.y -= G * TICK * TICK;
      x.now.lerp(x.aim, x.p.stiff * x.p.stiff * 0.5 / (1 + x.deep * 0.6) + (x.p.slip ?? 0) * 0.04 + (pulled ? x.soft * x.pull : 0)); // back to its own shape, less so further down
    }
    for (const x of P) { const n = x.n; N[n] = x.now.x; N[n + 1] = x.now.y; N[n + 2] = x.now.z; W[n] = x.was.x; W[n + 1] = x.was.y; W[n + 2] = x.was.z; }
    grabs(s); if (asked <= 0) { asked = FOR; for (const x of free) near(N[x.n], N[x.n + 1], N[x.n + 2], x.p, mine.get(x.p), x.near, x.m); for (const t of threads) { const m = t.a.n, n = t.b.n; near((N[m] + N[n]) * 0.5, (N[m + 1] + N[n + 1]) * 0.5, (N[m + 2] + N[n + 2]) * 0.5, t.a.p, mine.get(t.a.p), t.near, t.m); } } asked--;
    const at = N, E = ends, Q = tie, many = links.length;
    for (let round = 0; round < ROUNDS; round++) {
      for (let i = 0; i < many; i++) { const m = E[i * 2], n = E[i * 2 + 1], dx = at[n] - at[m], dy = at[n + 1] - at[m + 1], dz = at[n + 2] - at[m + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-6, long = Q[i * 4]; if (d > long && i >= firm) continue; const wa = Q[i * 4 + 2], wb = Q[i * 4 + 3], k = Q[i * 4 + 1] * (d < long && i < firm ? firmness[i] : 1) * (d - long) / d / (wa + wb), ka = k * wa, kb = -k * wb; at[m] += dx * ka; at[m + 1] += dy * ka; at[m + 2] += dz * ka; at[n] += dx * kb; at[n + 1] += dy * kb; at[n + 2] += dz * kb; }
      if (round % 2 === 0) for (let i = 0; i < threads.length; i++) pushThread(threads[i]); if (walls.length) behind(); for (let i = 0; i < free.length; i++) push(free[i]); if (holds.length) held(true);
    }
    for (const x of P) { const n = x.n; x.now.set(N[n], N[n + 1], N[n + 2]); x.was.set(W[n], W[n + 1], W[n + 2]); }
    if (overs.length) outside();
    for (const x of P) if (x.w) { const top = x.L.top ??= P.find((y) => y.L === x.L && !y.i); va.copy(x.now).sub(top.now); const d = va.length(); if (d > x.top * 1.02) x.now.copy(top.now).addScaledVector(va, x.top * 1.02 / d); } held(); // never longer than it is
  }

  // the bones: each stands at its point and turns with the piece below it (and with its neighbour, where there is one)
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3();
  const frame = (down, side, out) => { Y.copy(down).normalize(); Z.crossVectors(side, Y); if (Z.lengthSq() < 1e-8) return false; Z.normalize(); X.crossVectors(Y, Z); out.makeBasis(X, Y, Z); return true; };
  const down0 = new THREE.Vector3(), down1 = new THREE.Vector3(), side0 = new THREE.Vector3(), side1 = new THREE.Vector3();
  function pose() {
    asked = 0; for (const p of parts) for (const L of p.lines) L.on.getWorldQuaternion(L.turn ??= new THREE.Quaternion());
    for (const { p, at } of all) at.forEach((row, r) => row.forEach((x, i) => {
      const a = row[Math.max(0, i - 1)], b = row[Math.min(row.length - 1, i + 1)]; down0.copy(b.aim1).sub(a.aim1); down1.copy(b.now).sub(a.now);
      const l = p.ring && (at[r - 1] ?? (p.ring === 'closed' ? at.at(-1) : null)), n = p.ring && (at[r + 1] ?? (p.ring === 'closed' ? at[0] : null)), s = l?.[i] ?? x, e = n?.[i] ?? x;
      let turned = false;
      if (s !== e) { side0.copy(e.aim1).sub(s.aim1); side1.copy(e.now).sub(s.now); turned = frame(down0, side0, ma) && frame(down1, side1, mb); if (turned) qa.setFromRotationMatrix(mb.multiply(ma.transpose())); }
      if (!turned) qa.setFromUnitVectors(down0.normalize(), down1.normalize());
      if (!x.w && p.ring) qa.identity(); // the seam at the waist stays with the hip: what is above it hangs on it too
      qb.copy(x.L.turn); qc.copy(qb).invert().multiply(qa).multiply(qb); x.b.quaternion.copy(qc); // a turn in the world, seen from the bone it hangs on. Worked out beside the bone: each change of a bone's own turn has three.js work out its angles too
      x.b.position.copy(x.now).applyMatrix4(x.L.inv); x.b.updateMatrixWorld(true);
    }));
  }

  // a skirt thrown up in a jump kick came to lie bunched over the thighs and stayed there: with the legs down and most of its hem still up,
  // the body lets it through (slip, 0 to 1) and it goes back to its own shape, until it hangs again
  const skirts = all.filter(({ p }) => p.ring && !p.behind && !p.over).map(({ p, at }) => ({ p, ends: at.map((row) => row.at(-1)), up: 0, down: false })), thighs = solid.filter((c) => /Thigh/.test(c.a.name) && !c.pa);
  function slide(dt) {
    va.set(0, 0, 0); for (const x of thighs) va.add(vb.copy(x.hb).sub(x.ha)); va.transformDirection(hip.matrixWorld); const legs = Math.min(...thighs.map((c) => vb.copy(c.b1).sub(c.a1).normalize().dot(va))); // va: down, as her hip has it
    for (const s of skirts) {
      let high = 0, short = 0; for (const x of s.ends) { const top = x.L.top; if (!top) continue; const rest = vb.copy(x.aim1).sub(top.aim1).dot(va); const hangs = vb.copy(x.now).sub(top.now).dot(va) / rest; if (hangs < 0.5) high++; if (hangs < 0.75) short++; }
      s.up = legs > 0.6 && high > s.ends.length * 0.4 ? s.up + dt : 0; if (s.up > 0.1) s.down = true; if (legs < 0.3 || short < s.ends.length * 0.1) s.down = false;
      s.p.slip = Math.max(0, Math.min(1, (s.p.slip ?? 0) + (s.down ? dt / 0.1 : -dt / 0.3)));
    }
  }

  let big = 1;
  function fit({ size = big, floor: ground = floor }) { // all that is a length in the world goes along (a stopper has its own r)
    const k = size / big, near = k === 1 && (ground === floor || (ground !== null && floor !== null && Math.abs(ground - floor) < 1)); floor = ground; if (near) return; // said again in every picture, or walking down a ramp: it goes on swinging (hung anew each time, a cape took 90 steps a picture)
    fresh = true; if (k === 1) return; hung = null; grown *= k; big = size; // another floor alone: how it hung still holds, seen from the hip
    for (const l of links) l.long *= k; ties(); for (const x of P) { x.top *= k; x.still = null; } for (const p of parts) p.thick *= k; for (const o of overs) o.gap *= k;
    for (const c of solid) if (!c.pa) { c.r *= k; c.r2 *= k; }
  }

  // other sizes and places for the bars, at once (the Character designer): the whole list, as given at first
  let changed = null; function bars(list) { changed = list; for (const n of list) for (const c of solid) if (c.id === barId(n) && !c.pa) { c.r = n.r * grown; c.r2 = (n.r2 ?? n.r) * grown; shift(c, n.move); } }

  const hangs = () => { const a = new Float64Array(P.length * 7); P.forEach(({ b }, i) => { b.position.toArray(a, i * 7); b.quaternion.toArray(a, i * 7 + 3); }); return a; };
  // aim1 and now go along: arm-room.js asks how far the coat is out
  const hang = (a) => { spots(); P.forEach((x, i) => { x.b.position.fromArray(a, i * 7); x.b.quaternion.fromArray(a, i * 7 + 3); x.b.updateMatrixWorld(true); x.now.copy(x.b.position).applyMatrix4(x.L.on.matrixWorld); }); };

  // everything that is carried from one picture to the next, in one row of numbers: read (from: null) or taken on
  const state = (from = null) => {
    const out = []; let i = 0; const n = (x) => { if (from) return from[i++]; out.push(x); return x; }, v = (x) => { x.x = n(x.x); x.y = n(x.y); x.z = n(x.z); };
    for (const x of P) { v(x.now); v(x.was); v(x.aim0); v(x.give); const s = n(x.still ?? NaN); x.still = Number.isNaN(s) ? null : s; }
    for (const p of parts) p.slip = n(p.slip ?? 0); for (const s of skirts) { s.up = n(s.up); s.down = !!n(+s.down); }
    for (const c of solid) { v(c.a0); v(c.b0); } for (const w of walls) for (const q of w.planes) { v(q.o0); v(q.n0); }
    left = n(left); fresh = !!n(+fresh); if (!n(+!!hung)) hung = null; else { hung ??= { at: P.map(() => new THREE.Vector3()), limbs: solid.map(() => [new THREE.Vector3(), new THREE.Vector3()]) }; hung.at.forEach(v); hung.limbs.forEach((l) => l.forEach(v)); }
    asked = 0; return out;
  };
  const needs = [...new Set([hip, by.Spine02, ...parts.flatMap((p) => p.lines.map((L) => L.on)), ...solid.flatMap((c) => [c.a, c.b]), ...walls.flatMap((w) => w.planes.map((q) => q.b))])].filter(Boolean), rest0 = needs.map((b) => [b.name, [...b.matrixWorld.elements]]);
  const copy = () => (holds.length || given || [...swept.values()].some((s) => s.k > 0) ? null : { bones: rest0, parts: plain, body, askAll, stops: stops.map(({ c, ...s }) => ({ ...s, r: c.r })), changed, big, floor, floor0, stiff: parts.map((p) => p.stiff), deep: P.map((x) => x.deep), state: state() });
  function take(c) { // right after it was made as the other one was
    for (const s of c.stops) { by[s.on].matrixWorld.fromArray(s.at); hip.matrixWorld.fromArray(s.hip); stopper({ ...s, a: new THREE.Vector3(...s.a), b: new THREE.Vector3(...s.b) }); }
    fit({ size: c.big, floor: c.floor }); if (c.changed) bars(c.changed); parts.forEach((p, i) => { p.stiff = c.stiff[i]; }); P.forEach((x, i) => { x.deep = c.deep[i]; }); state(c.state);
  }
  return {
    parts, solid, bones: mesh.skeleton.bones, fit, bars, hangs, hang, copy, take, get ticks() { return ticks; }, // how many small steps so far: tests
    // how deep the worst thread of a part lies inside a limb, as a share of its thickness (0: none; not at the hip joint, where a coat lies close): tests
    inside(name, limb = /Thigh|Calf/) { let most = 0, worst = null; const s0 = new THREE.Vector3(), s1 = new THREE.Vector3(), ray = new THREE.Ray(); for (const { a, b, soft } of links) { if (a.p.name !== name || soft < 0.5) continue; for (const c of solid) { if (!limb.test(c.a.name)) continue; va.copy(c.b1).sub(c.a1); const l = va.length(); ray.origin.copy(c.a1); ray.direction.copy(va).divideScalar(l); const d = Math.sqrt(ray.distanceSqToSegment(a.now, b.now, s0, s1)), k = s0.distanceTo(c.a1) / l; if (k <= 1 && (k > 0.3 || !/Thigh/.test(c.a.name))) { const q = 1 - d / (c.r + (c.r2 - c.r) * k); if (q > most) { most = q; worst = `${c.a.name} ${k.toFixed(2)} ${a.b.name} ${b.b.name}`; } } } } this.worst = worst; return most; },
    rest(kept = null, anew = false) { fresh = true; given = kept; if (anew) hung = null; }, keep() { ma.copy(hip.matrixWorld).invert(); const at = new Float64Array(P.length * 3); P.forEach((x, i) => va.copy(x.now).applyMatrix4(ma).toArray(at, i * 3)); return { at, bones: hangs() }; }, sweep, stopper, grip, points: (name) => P.filter((x) => x.p.name === name).map((x) => x.now), at: P,
    step(dt, { wind = [0, 0, 0] } = {}) {
      for (const p of parts) for (const L of p.lines) L.inv = (L.inv ?? new THREE.Matrix4()).copy(L.on.matrixWorld).invert();
      sweeps(); pressing(); reach(); if (fresh) settle(wind); else {
        // a jump, or turned round from one picture to the next (hair would be wound round her head): it hangs anew
        spots(); limbs(); standWalls(); if (P.some((x) => !x.w && x.aim1.distanceTo(x.aim0) > FAR) || walls.some((w) => w.planes.some((q) => q.n0.dot(q.n1) < 0))) { settle(wind); done(); return pose(); }
        slide(dt); left = Math.min(left + dt, MOST * TICK); const n = Math.floor(left / TICK + 1e-6); left -= n * TICK;
        for (let i = 1; i <= n; i++) tick(i / n, wind);
        if (!n) return pose();
      }
      done(); pose();
    },
  };
}

// the swing of a copy: its bones are no more than their places, which whoever steps it writes into .places (name, matrix) before each step
function twin(c) {
  const still = (b) => { b.matrixAutoUpdate = b.matrixWorldAutoUpdate = false; b.quaternion._onChange(() => {}); return b; }, by = new Map(), bone = (name, at) => { const b = still(new THREE.Bone()); b.name = name; b.matrixWorld.fromArray(at); by.set(name, b); return b; };
  for (const [name, at] of c.bones) bone(name, at); for (const s of c.stops) if (!by.has(s.on)) bone(s.on, s.at);
  const parts = c.parts.map((p) => ({ ...p, lines: p.lines.map((L) => ({ on: by.get(L.on), home: L.home.map((v) => new THREE.Vector3(...v)), bones: L.home.map(() => still(new THREE.Bone())) })) }));
  const all = [...by.values()], swing = createSwing({ skeleton: { bones: all } }, parts, { body: c.body, floor: c.floor0, askAll: c.askAll }); swing.take(c); return { swing, places: all };
}
return { addSwing, createSwing, twin };
}
