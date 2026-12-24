// The Christmas set (docs/gear.md): one piece for every slot, drawn here with no file, for everyone and free.
//   christmas({ dotCloud, piece, PLACE })   -> { id: (body, glow, { fit }) => what makePiece returns }   (pieces.js)
// Many small shapes of one colour are one mesh (`heap`), so a piece stays a handful of draws on a phone.
import * as THREE from 'three';
import { GEAR } from './gear.js';

const V = (...a) => new THREE.Vector3(...a), UP = V(0, 1, 0), TAU = Math.PI * 2;
const rough = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...o });
const shiny = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.22, metalness: 0.3 });
const chance = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; // the same piece every time

// a mesh of many shapes: put(geometry, [x, y, z], { turn, scale, look }); look: where its top points
function heap(material) {
  const pos = [], nor = [], o = new THREE.Object3D();
  return {
    put(geo, at, { turn = null, scale = 1, look = null } = {}) {
      o.position.set(...at); o.rotation.set(...(turn ?? [0, 0, 0])); if (look) o.quaternion.setFromUnitVectors(UP, look); if (Array.isArray(scale)) o.scale.set(...scale); else o.scale.setScalar(scale); o.updateMatrix();
      const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(o.matrix); for (const [to, k] of [[pos, 'position'], [nor, 'normal']]) for (const x of g.attributes[k].array) to.push(x);
      g.dispose();
    },
    mesh() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); return new THREE.Mesh(g, material); },
  };
}
const puff = new THREE.IcosahedronGeometry(1, 2), white = () => rough(0xf4f1ea, { roughness: 1 });
{ const P = puff.attributes.position, N = puff.attributes.normal; for (let i = 0; i < P.count; i++) N.setXYZ(i, P.getX(i), P.getY(i), P.getZ(i)); } // round, not in facets
// a rim of fur round an oval: rx, rz wide, thick; two rows of puffs that do not line up
function fur(h, rx, rz, thick, y = 0, seed = 7) {
  const r = chance(seed), n = Math.round(TAU * Math.max(rx, rz) / (thick * 0.62));
  for (const row of [-1, 1]) for (let i = 0; i < n; i++) { const a = (i + row * 0.25) / n * TAU; h.put(puff, [Math.cos(a) * rx, y + row * thick * 0.36 + (r() - 0.5) * thick * 0.25, Math.sin(a) * rz], { scale: thick * (0.68 + r() * 0.24) }); }
}

export const christmas = ({ dotCloud, piece, PLACE }) => ({
  // a red cone that starts as wide as the hair is, bends over and ends in a white ball
  santa(body, glow, { fit = {} } = {}) {
    const w = body.face.width, { x, y, front } = body.face, low = y + w * 0.52, near = (px, py) => py > low - w * 0.08 && py < low + w * 0.14 && Math.abs(px - x) < w * 0.95;
    const [l, r] = body.range(near, 0), [b, f] = body.range(near, 2), k = fit.size ?? 1, half = (lo, hi, most) => Math.min(Math.max((hi - lo) / 2, w * 0.56), w * most) * k;
    const rx = half(l, r, 0.86), rz = half(b, f, 0.95), g = new THREE.Group(), tall = w * 1.12;
    const way = new THREE.CatmullRomCurve3([V(0, 0, 0), V(0, tall * 0.42, -w * 0.02), V(w * 0.12, tall * 0.78, -w * 0.08), V(w * 0.52, tall * 0.92, -w * 0.16), V(w * 0.92, tall * 0.62, -w * 0.16)]), N = 30, M = 40, pos = [], idx = [];
    for (let i = 0; i <= N; i++) { // rings along the bend, narrower towards the tip, with soft folds where it turns
      const u = i / N, c = way.getPoint(u), t = way.getTangent(u), side = V(0, 0, 1).cross(t).normalize().negate(), out = t.clone().cross(side).normalize(), s = (1 - u) ** 0.8 * 0.97 + 0.07, fold = 1 + 0.05 * Math.sin(u * 34) * Math.min(1, u * 2.4);
      for (let j = 0; j <= M; j++) { const a = j / M * TAU, p = c.clone().addScaledVector(side, Math.cos(a) * rx * s * fold).addScaledVector(out, Math.sin(a) * rz * s * fold); pos.push(p.x, p.y, p.z); if (i < N && j < M) { const q = i * (M + 1) + j, z = q + M + 1; idx.push(q, q + 1, z, q + 1, z + 1, z); } }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const h = heap(white()), tip = way.getPoint(1), rand = chance(5); fur(h, rx, rz, w * 0.17);
    for (let i = 0; i < 26; i++) { const e = Math.acos(1 - 2 * (i + 0.5) / 26), a = i * 2.4; h.put(puff, [tip.x + Math.sin(e) * Math.cos(a) * w * 0.1, tip.y - w * 0.06 + Math.cos(e) * w * 0.1, tip.z + Math.sin(e) * Math.sin(a) * w * 0.1], { scale: w * (0.08 + rand() * 0.03) }); }
    g.add(new THREE.Mesh(geo, rough(0xb3121d, { side: THREE.DoubleSide })), h.mesh());
    g.position.set((Math.max(l, x - w * 0.86) + Math.min(r, x + w * 0.86)) / 2, low + (fit.up ?? 0), Math.min(f, front + w * 0.1) - rz * 0.98 - (fit.out ?? 0)); g.rotation.x = -(0.14 + (fit.lean ?? 0));
    return piece([{ object: g, bone: 'Head' }]);
  },

  // pads of fir twigs under a little snow, with baubles and small warm lights; one is made 1 wide, its outer side to +x
  fir(body, glow, { fit = {} } = {}) {
    const g = new THREE.Group(), r = chance(11), R = [0.46, 0.34, 0.42], at = (t, a, k = 1) => [Math.sin(t) * Math.cos(a) * R[0] * k, Math.cos(t) * R[1] * k - 0.08, Math.sin(t) * Math.sin(a) * R[2] * k];
    const needle = new THREE.ConeGeometry(0.02, 0.2, 4), twigs = [heap(rough(0x1f5a34)), heap(rough(0x2f7a44)), heap(rough(0x174428))], snow = heap(white()), core = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 10, 0, TAU, 0, 1.6), rough(0x123621, { side: THREE.DoubleSide }));
    core.scale.set(R[0] * 0.92, R[1] * 0.92, R[2] * 0.92); core.position.y = -0.08; g.add(core);
    for (let i = 0; i < 430; i++) { const t = Math.acos(1 - (i + 0.5) / 430 * 1.05), a = i * 2.39996; twigs[i % 3].put(needle, at(t, a, 1.04), { scale: 0.8 + r() * 0.6, look: V(...at(t, a)).setY(Math.cos(t) * 0.35 - 0.12 + r() * 0.2).add(V((r() - 0.5) * 0.4, 0, (r() - 0.5) * 0.4)).normalize() }); }
    for (let i = 0; i < 34; i++) { const t = Math.sqrt(i / 34) * 0.75, a = i * 2.4; snow.put(puff, at(t, a, 1.12), { scale: [0.075 + r() * 0.03, 0.035, 0.075 + r() * 0.03] }); }
    for (const [colour, spots] of [[0xc4141f, [[1.05, 0.5], [1.12, -1.5]]], [0xe0a32e, [[1.0, -0.45], [1.15, 1.6]]]]) { const h = heap(shiny(colour)); for (const [t, a] of spots) h.put(puff, at(t, a, 1.2), { scale: 0.095 }); g.add(h.mesh()); }
    const spots = []; for (let i = 0; i < 16; i++) spots.push(at(0.7 + (i % 3) * 0.32, i * 2.4 + 0.3, 1.24));
    const c = dotCloud(spots, body.shoulders * GEAR.fir.size * 0.11, glow, { colour: '#ffc05a', bright: 1.8 });
    g.add(...twigs.map((h) => h.mesh()), snow.mesh(), c.dots);
    return piece(PLACE.shoulders(g, GEAR.fir, fit, body), [c]);
  },

  // a full sack: presents, a cane and a star look out of its fur rim; 1 wide, the back's side to +z
  sack(body, glow, { fit = {} } = {}) {
    const g = new THREE.Group(), cloth = rough(0x7a4a28), r = chance(23), side = [[0.02, -0.62], [0.3, -0.61], [0.45, -0.5], [0.5, -0.3], [0.47, -0.08], [0.39, 0.12], [0.3, 0.24], [0.27, 0.3], [0.33, 0.4]].map(([x, y]) => new THREE.Vector2(x, y));
    const geo = new THREE.LatheGeometry(new THREE.SplineCurve(side).getPoints(34), 48), P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), k = 1 + 0.035 * Math.sin(a * 9 + y * 3) * (0.5 + y) + 0.02 * Math.sin(a * 5 - y * 9); P.setXYZ(i, x * k, y, z * k * 0.74); } // folds, flatter than wide
    geo.computeVertexNormals(); cloth.side = THREE.DoubleSide; g.add(new THREE.Mesh(geo, cloth));
    const rope = new THREE.Mesh(new THREE.TorusGeometry(0.285, 0.024, 8, 40), rough(0xd8b36a)); rope.rotation.x = Math.PI / 2; rope.scale.y = 0.76; rope.position.y = 0.27; g.add(rope);
    const rim = heap(white()); fur(rim, 0.34, 0.26, 0.07, 0.4, 3); g.add(rim.mesh());
    const box = new THREE.BoxGeometry(1, 1, 1), of = {}, into = (hex) => (of[hex] ??= heap(rough(hex, { roughness: 0.5 })));
    const gift = (x, y, z, s, turn, paper, ribbon) => { // a box, two ribbons round it, a bow on top
      into(paper).put(box, [x, y, z], { scale: s, turn }); const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.set(...turn); o.updateMatrix();
      for (const t of [[s * 1.03, s * 1.03, s * 0.2], [s * 0.2, s * 1.03, s * 1.03]]) into(ribbon).put(box, [x, y, z], { scale: t, turn });
      for (const k of [-1, 1]) into(ribbon).put(puff, V(k * s * 0.17, s * 0.58, 0).applyMatrix4(o.matrix).toArray(), { scale: [s * 0.17, s * 0.09, s * 0.1], turn });
    };
    gift(-0.15, 0.5, 0.0, 0.27, [0.1, 0.5, 0.18], 0xb3121d, 0xe9b44a); gift(0.15, 0.47, -0.05, 0.24, [-0.15, -0.3, -0.2], 0x1f6b3c, 0xf4f1ea); gift(0.02, 0.65, 0.03, 0.2, [0.1, 0.9, -0.1], 0x2c4fa8, 0xe9b44a);
    for (const h of Object.values(of)) g.add(h.mesh());
    const dust = []; for (let i = 0; i < 22; i++) { const a = r() * TAU, d = 0.12 + r() * 0.3; dust.push([Math.cos(a) * d, 0.5 + r() * 0.55, Math.sin(a) * d * 0.7]); }
    const c = dotCloud(dust, body.shoulders * GEAR.sack.size * 0.035, glow, { colour: '#ffd27a', bright: 1.6 }); g.add(c.dots);
    return piece(PLACE.back(g, GEAR.sack, fit, body), [c], { tick(t) { c.dots.position.y = Math.sin(t * 1.1) * 0.03; c.dots.rotation.y = Math.sin(t * 0.4) * 0.3; } });
  },

  // a candy cane as long as a leg: red and green lines wind round the white; 1 tall
  cane(body, glow, { fit = {} } = {}) {
    const g = new THREE.Group(), r = 0.032, R = 0.115, way = new THREE.CurvePath(), top = 0.5 - R - r; way.add(new THREE.LineCurve3(V(0, -0.5 + r, 0), V(0, top, 0)));
    way.add(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const a = Math.PI - i / 12 * Math.PI * 1.12; return V(R + Math.cos(a) * R, top + Math.sin(a) * R, 0); })));
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 64; const x = cv.getContext('2d'), N = 13, step = 1024 / N; x.fillStyle = '#f7f3ec'; x.fillRect(0, 0, 1024, 64);
    for (const [colour, from, wide] of [['#c4141f', 0, 0.44], ['#1f7a42', 0.66, 0.13]]) { x.fillStyle = colour; for (let i = -1; i <= N; i++) { const a = (i + from) * step; x.beginPath(); x.moveTo(a, 0); x.lineTo(a + step * wide, 0); x.lineTo(a + step * (1 + wide), 64); x.lineTo(a + step, 64); x.fill(); } } // one turn on is the next line, so they meet round the back
    const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    const sugar = new THREE.MeshStandardMaterial({ map, roughness: 0.18 }), ends = new THREE.MeshStandardMaterial({ color: 0xf7f3ec, roughness: 0.18 }), h = heap(ends);
    for (const u of [0, 1]) h.put(puff, way.getPoint(u).toArray(), { scale: r });
    g.add(new THREE.Mesh(new THREE.TubeGeometry(way, 90, r, 18), sugar), h.mesh());
    const bow = heap(shiny(0xc4141f)); for (const k of [-1, 1]) { bow.put(puff, [k * 0.06, top - 0.09, 0.035], { scale: [0.055, 0.032, 0.022], turn: [0, 0, k * 0.35] }); bow.put(puff, [k * 0.03, top - 0.16, 0.035], { scale: [0.017, 0.06, 0.012], turn: [0, 0, k * 0.35] }); } bow.put(puff, [0, top - 0.09, 0.045], { scale: 0.024 }); g.add(bow.mesh());
    g.rotation.z = Math.PI; // held like a walking cane: the bend above the fist, the end down
    return piece(PLACE.hand(g, GEAR.cane, fit, body));
  },

  // a small reindeer that flies along, its nose the brightest thing about it; 1 wide, looking to +z
  reindeer(body, glow, { fit = {} } = {}) {
    const g = new THREE.Group(), coat = heap(rough(0x8a5a34)), pale = heap(rough(0xd9b48a)), horn = heap(rough(0xe6d3ae)), dark = heap(shiny(0x120c0a)), red = heap(rough(0xb3121d)), gold = heap(shiny(0xe0a32e));
    coat.put(puff, [0, 0, 0], { scale: [0.27, 0.28, 0.27] }); pale.put(puff, [0, -0.09, 0.2], { scale: [0.17, 0.14, 0.17] });
    const rod = new THREE.CylinderGeometry(0.7, 1, 1, 8), bone = (a, b, r) => { const d = b.clone().sub(a), n = d.length(); horn.put(rod, a.clone().addScaledVector(d, 0.5).toArray(), { scale: [r, n, r], look: d.normalize() }); horn.put(puff, b.toArray(), { scale: r * 0.72 }); };
    for (const k of [-1, 1]) {
      coat.put(puff, [k * 0.31, 0.1, -0.02], { scale: [0.13, 0.055, 0.07], turn: [0, 0, k * 0.35] }); pale.put(puff, [k * 0.32, 0.1, 0.025], { scale: [0.09, 0.032, 0.04], turn: [0, 0, k * 0.35] });
      dark.put(puff, [k * 0.105, 0.07, 0.235], { scale: [0.036, 0.05, 0.025] });
      const p = [V(k * 0.1, 0.24, -0.03), V(k * 0.19, 0.4, -0.05), V(k * 0.33, 0.52, -0.04), V(k * 0.36, 0.7, -0.02)]; bone(p[0], p[1], 0.027); bone(p[1], p[2], 0.024); bone(p[2], p[3], 0.02); bone(p[1], V(k * 0.13, 0.57, 0), 0.018); bone(p[2], V(k * 0.48, 0.58, 0), 0.017);
    }
    red.put(new THREE.TorusGeometry(0.21, 0.04, 10, 32), [0, -0.2, -0.02], { turn: [Math.PI / 2 + 0.1, 0, 0] }); gold.put(puff, [0, -0.29, 0.17], { scale: 0.06 }); // collar and bell
    const nose = new THREE.Mesh(puff, new THREE.MeshStandardMaterial({ color: 0xff2a1e, emissive: 0xff2010, emissiveIntensity: 1.3, roughness: 0.3 })); nose.position.set(0, -0.03, 0.375); nose.scale.setScalar(0.062);
    const k = body.shoulders * GEAR.reindeer.size, shine = dotCloud([[0, -0.03, 0.42]], k * 0.36, glow, { colour: '#ff4a34', bright: 1.1 }), tail = []; for (let i = 0; i < 18; i++) tail.push([Math.sin(i * 1.9) * 0.05 * (1 + i / 9), -0.1 + Math.cos(i * 2.3) * 0.05, -0.3 - i * 0.045]);
    const c = dotCloud(tail, k * 0.06, glow, { bright: 1.2 }); g.add(...[coat, pale, horn, dark, red, gold].map((h) => h.mesh()), nose, shine.dots, c.dots);
    return piece(PLACE.beside(g, GEAR.reindeer, fit, body), [shine, c], { tick(t) { nose.material.emissiveIntensity = 1.2 + 0.4 * Math.sin(t * 2.4); g.rotation.z = Math.sin(t * 1.1) * 0.09; } });
  },
});
