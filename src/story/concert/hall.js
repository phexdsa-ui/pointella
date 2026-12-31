// The golden hall of the concert film (docs/concert-film.md): a ship's hall out in space, so its windows and its ceiling are open to the stars. One bay of the wall, drawn along both sides;
// an organ with a clock of dots over it; chandeliers of dots; masses of flowers. All built here, no files.
//   const H = await createHall(stage, root, { around, light, statues })       around: what the gold mirrors; statues: [geometry, ...] of people who carry the balcony (concert.js)
//     .show(t, { clock: seconds to midnight, glow: 1, wave: seconds since the triangle })
//     .chairs(seats)     a chair under each [{ p, yaw, h }]      PLAN  the measures
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { seeded } from '../intro/kit.js';
import { createLamps } from '../party/lamps.js';
import { place, placed, statue } from './parts.js';

const PI = Math.PI;
export const PLAN = { wide: 56, back: -82, front: 188, floor: -5, bay: 15, top: 100, balcony: 22, edge: 19, steps: [[25, 1.1], [33, 2.3], [41, 3.7], [49, 5.3]], stepOf: (r) => PLAN.steps.reduce((y, [a, h]) => (r > a ? h : y), 0) };
const GOLD = [0.86, 0.56, 0.2], PALE = [0.62, 0.54, 0.40], RED = [0.17, 0.012, 0.022], WOOD = [0.30, 0.15, 0.07], WHITE = [0.74, 0.69, 0.60];

// scrolls, leaves and a rosette, as heights: a tile that repeats
function ornament() {
  const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'); g.fillStyle = '#3a3a3a'; g.fillRect(0, 0, N, N); g.lineCap = 'round';
  const rise = (path, w) => { for (let i = 0; i <= 6; i++) { const k = i / 6, v = 60 + 190 * Math.sin(k * PI / 2); g.strokeStyle = g.fillStyle = `rgb(${v},${v},${v})`; g.lineWidth = w * (1 - k * 0.86); g.beginPath(); path(); g.stroke(); } };
  for (const [sx, sy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { g.save(); g.translate(N / 2, N / 2); g.scale(sx, sy);
    rise(() => { for (let a = 0; a < 11; a += 0.2) { const r = 78 * Math.exp(-a * 0.17), x = 150 + r * Math.cos(a + 2.6), y = 128 + r * Math.sin(a + 2.6); a ? g.lineTo(x, y) : g.moveTo(x, y); } }, 22); rise(() => { g.moveTo(40, 30); g.quadraticCurveTo(60, 120, 84, 168); }, 18); rise(() => { g.moveTo(210, 60); g.quadraticCurveTo(246, 120, 206, 214); }, 16);
    for (let i = 0; i < 6; i++) { const a = 0.3 + i * 0.62; rise(() => { g.moveTo(150 + 74 * Math.cos(a), 128 + 74 * Math.sin(a)); g.lineTo(150 + 104 * Math.cos(a + 0.22), 128 + 104 * Math.sin(a + 0.22)); }, 17); } g.restore(); }
  g.save(); g.translate(N / 2, N / 2); for (let i = 0; i < 10; i++) { g.rotate(PI / 5); rise(() => { g.moveTo(20, 0); g.lineTo(46, 0); }, 22); } rise(() => { g.arc(0, 0, 9, 0, 7); }, 20); g.restore(); for (const y of [6, N - 6]) rise(() => { g.moveTo(0, y); g.lineTo(N, y); }, 12); for (let i = 0; i < 16; i++) rise(() => { g.arc(16 + i * 32, 22, 4, 0, 7); }, 9);
  g.fillStyle = '#fff'; g.fillRect(0, N / 2 - 3, 6, 6); // the smooth spot: plain parts look only there
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t;
}
function parquet() { const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), rnd = seeded(5), W = 64, L = 256; g.fillStyle = '#5a341a'; g.fillRect(0, 0, N, N); for (let y = 0; y < N / W; y++) for (let x = -1; x < N / L + 1; x++) { const k = 0.8 + rnd() * 0.4, X = x * L + (y % 4) * W, Y = y * W; g.fillStyle = `rgb(${150 * k},${92 * k},${48 * k})`; g.fillRect(X + 1, Y + 1, L - 2, W - 2); g.globalAlpha = 0.16; for (let i = 0; i < 7; i++) { g.fillStyle = rnd() < 0.5 ? '#2c1406' : '#e0a868'; g.fillRect(X + 1, Y + 2 + rnd() * (W - 6), L - 2, 1 + rnd() * 2); } g.globalAlpha = 1; } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

// a part: its colour, how much metal and how rough; `deco`: how large a tile of ornament is, 0 none
const M4 = new THREE.Matrix4();
function part(g, [r, gg, b], metal, rough, deco = 0) {
  g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, P = g.attributes.position, N = g.attributes.normal, uv = new Float32Array(n * 2), col = new Float32Array(n * 3), mr = new Float32Array(n * 2); g.deleteAttribute('uv1');
  for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.abs(N.getX(i)), h = Math.abs(N.getY(i)); if (deco) { uv[i * 2] = (a > 0.6 ? z : h > 0.6 ? x : x) / deco + 0.5; uv[i * 2 + 1] = (h > 0.6 ? z : y) / deco; } else { uv[i * 2] = 0.005; uv[i * 2 + 1] = 0.5; } col.set([r, gg, b], i * 3); mr.set([metal, rough], i * 2); }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aMR', new THREE.BufferAttribute(mr, 2)); return g;
}
const at = (g, x, y, z, ry = 0, rz = 0, rx = 0) => g.applyMatrix4(M4.makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z));
const box = (w, h, d, x, y, z) => at(new THREE.BoxGeometry(w, h, d), x, y, z);
const gold = (g, deco = 0, rough = 0.3) => part(g, GOLD, 0.92, rough, deco), pale = (g, deco = 0) => part(g, PALE, 0, 0.72, deco), red = (g) => part(g, RED, 0, 0.85), white = (g, deco = 0) => part(g, WHITE, 0.05, 0.45, deco);
const plate = (shape, thick) => new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false, curveSegments: 20 });
const rect = (w, h, y0 = 0) => new THREE.Shape([[-w / 2, y0], [w / 2, y0], [w / 2, y0 + h], [-w / 2, y0 + h]].map((p) => new THREE.Vector2(...p)));
const arch = (w, h, y0, S = new THREE.Path()) => { S.moveTo(-w / 2, y0); S.lineTo(-w / 2, y0 + h - w / 2); S.absarc(0, y0 + h - w / 2, w / 2, PI, 0, true); S.lineTo(w / 2, y0); S.closePath(); return S; };

// a flower: five petals and a heart, or a leaf
function flower(leaf) {
  const P = [], C = [], tri = (a, b, c, k, l, m) => { P.push(...a, ...b, ...c); C.push(k, k, k, l, l, l, m, m, m); }; if (leaf) { for (const s of [-1, 1]) { tri([0, 0, 0], [s * 0.32, 0.5, 0.1], [0, 0.5, 0.0], 0.5, 0.9, 0.7); tri([0, 0.5, 0], [s * 0.32, 0.5, 0.1], [0, 1.25, 0.25], 0.7, 0.9, 1); } } else for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 6; i++) { const a = (i + ring * 0.5) / 6 * 2 * PI, r = ring ? 0.36 : 0.62, y = ring ? 0.42 : 0.2, q = (b, R, Y) => [Math.cos(b) * R, Y, Math.sin(b) * R]; tri(q(a, 0.05, 0.1), q(a - 0.55, r * 0.8, y), q(a + 0.55, r * 0.8, y), 0.35, 0.85, 0.85); tri(q(a - 0.55, r * 0.8, y), q(a, r * 1.15, y * 1.15), q(a + 0.55, r * 0.8, y), 0.85, 1.1, 0.85); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}

export async function createHall(stage, root, { around, light = false, step = async () => {} }) {
  const rnd = seeded(1867), deco = ornament(), W = PLAN.wide, F = PLAN.floor, L = PLAN.bay, n = Math.round((PLAN.front - PLAN.back) / L), hall = new THREE.Group(), pillars = Array.from({ length: n + 1 }, (_, i) => PLAN.back + i * L).slice(1, -1).flatMap((z, i) => [[-W + 8.6, z, PI / 2, i], [W - 8.6, z, -PI / 2, i + 1]]); root.add(hall);
  const uWave = { value: new THREE.Vector4(0, 8, -60, -1) }; // where the triangle rang, and how far its light has come
  const mat = new THREE.MeshStandardMaterial({ map: deco, bumpMap: deco, bumpScale: 2.4, vertexColors: true, metalness: 1, roughness: 1, envMap: around, envMapIntensity: 1, side: THREE.DoubleSide });
  const uHouse = { value: 1 }, lit = (m, mr = true) => { m.onBeforeCompile = (s) => { s.uniforms.uWave = uWave; s.uniforms.uHouse = uHouse; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${mr ? 'attribute vec2 aMR; varying vec2 vMR;' : ''} varying vec3 vPlace;`).replace('#include <project_vertex>', `#include <project_vertex>\n${mr ? 'vMR = aMR;' : ''} { vec4 q = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nvPlace = (modelMatrix * q).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${mr ? 'varying vec2 vMR;' : ''} varying vec3 vPlace; uniform vec4 uWave; uniform float uHouse;`).replace('#include <opaque_fragment>', `{ float x = abs(vPlace.x), y = vPlace.y; float under = smoothstep(${W - 15}.0, ${W - 2}.0, x) * smoothstep(23.0, 21.0, y) * mix(0.35, 0.72, smoothstep(22.0, -2.0, y)), up = 0.34 * smoothstep(52.0, 99.0, y), low = 0.25 * smoothstep(3.0, -5.0, y) * step(19.0, vPlace.z), away = (1.0 - uHouse) * smoothstep(12.0, 60.0, vPlace.z + y * 0.35); outgoingLight = (outgoingLight - totalEmissiveRadiance) * (1.0 - under) * (1.0 - up) * (1.0 - low) * (1.0 - away) + totalEmissiveRadiance; }
#include <opaque_fragment>`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float d = distance(vPlace, uWave.xyz), k = uWave.w < 0.0 ? 0.0 : exp(-pow((d - uWave.w) / 7.0, 2.0)) * exp(-uWave.w * 0.006) + 0.25 * exp(-pow(max(0.0, uWave.w - d) / 40.0, 2.0)) * step(d, uWave.w) * exp(-uWave.w * 0.012); totalEmissiveRadiance += diffuseColor.rgb * k * vec3(2.2, 1.9, 1.5); }');
    if (mr) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'float high = texture2D(map, vMapUv).r; diffuseColor.rgb *= mix(0.86 + 0.16 * smoothstep(0.2, 0.9, high), 0.34 + 0.72 * smoothstep(0.12, 0.9, high), vMR.x);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vMR.y + 0.25 * (1.0 - high) * vMR.x, 0.05, 1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMR.x;'); }; m.customProgramCacheKey = () => `hall${mr}`; return m; }; lit(mat);
  const many = (geo, m, places, cast = false) => { const o = new THREE.InstancedMesh(geo, m, places.length); places.forEach((p, i) => o.setMatrixAt(i, p)); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = cast; hall.add(o); return o; }, put = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z), zs = Array.from({ length: n }, (_, i) => PLAN.back + (i + 0.5) * L);
  // walls, ceiling, organ: built in Blender (tools/blender/room.py). Metal and glass keep their own look, the triangle's light runs over all of it
  { const both = zs.flatMap((z) => [place(-W, 0, z), place(W, 0, z, PI)]), ends = Array.from({ length: 7 }, (_, i) => (i - 3) * 16), front = ends.map((x) => place(x, 0, PLAN.front, PI / 2, 16 / 15)), back = ends.map((x) => place(x, 0, PLAN.back, -PI / 2, 16 / 15));
    hall.add(await placed('room', { light }, { Low: [...both, ...front], Mid: [...both, ...front], High: [...both, ...front, ...back], Ceiling: zs.map((z) => place(0, 0, z)), Organ: [place(0, 0, PLAN.back)], Seat: pillars.map(([x, z, ry]) => place(x, 0, z, ry)) }, (m) => {
      m.envMap = around; m.envMapIntensity = { gold: 1.35, silver: 1.3, marble: 1, wood: 0.8 }[m.name] ?? 0.55; if (m.name === 'glass') m.emissiveIntensity = 1.5; if (m.name === 'plaster') { m.color.setRGB(1.3, 1.32, 1.3); m.envMapIntensity = 0.8; } lit(m, false); })); } await step(0.4);

  // the floor and the stage, its steps for the rows behind
  const wood = parquet(), floorMat = lit(new THREE.MeshStandardMaterial({ map: wood, roughness: 0.42, metalness: 0, envMap: around, envMapIntensity: 0.8 }), false), stageMat = lit(new THREE.MeshStandardMaterial({ map: wood, color: 0xf0d8b8, roughness: 0.38, metalness: 0, envMap: around, envMapIntensity: 0.9 }), false);
  const flat = (g, k) => { const P = g.attributes.position, N = g.attributes.normal, uv = g.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) + (Math.abs(N.getY(i)) > 0.5 ? 0 : P.getZ(i))) / k, (Math.abs(N.getY(i)) > 0.5 ? P.getZ(i) : P.getY(i)) / k); return g; };
  const floor = new THREE.Mesh(flat(new THREE.PlaneGeometry(2 * W, 200, 1, 1).rotateX(-PI / 2).translate(0, F, 90), 26), floorMat); floor.receiveShadow = true; hall.add(floor);
  { const G = [new THREE.BoxGeometry(2 * W, -F, PLAN.edge - PLAN.back).toNonIndexed().translate(0, F / 2, (PLAN.edge + PLAN.back) / 2)]; let y0 = 0; for (const [r, y] of PLAN.steps) { const s = new THREE.Shape(); s.moveTo(-W, 6); s.lineTo(-W, 90); s.lineTo(W, 90); s.lineTo(W, 6); s.lineTo(r, 6); s.absarc(0, 0, r, 0.0, PI, false); s.lineTo(-r, 6); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: y - y0, bevelEnabled: false, curveSegments: 48 }); g.rotateX(-PI / 2).translate(0, y0, 0); G.push(g); y0 = y; }
    for (const g of G) flat(g, 26); const o = new THREE.Mesh(mergeGeometries(G), stageMat); o.receiveShadow = true; hall.add(o);
    // the conductor's step with a golden rail behind, a golden front along the stage
    const R = [part(at(new THREE.CylinderGeometry(4.6, 4.8, 1.2, 40), 0, 0.6, 0), WOOD, 0, 0.35), gold(at(new THREE.TorusGeometry(4.7, 0.16, 8, 48), 0, 1.15, 0, 0, 0, PI / 2)), gold(box(2 * W, 4.6, 0.7, 0, F / 2, PLAN.edge + 0.3), 4.6), gold(box(2 * W, 0.5, 1.3, 0, -0.1, PLAN.edge + 0.3))];
    for (let i = 0; i <= 10; i++) { const a = PI * (0.12 + 0.76 * i / 10); R.push(gold(at(new THREE.CylinderGeometry(0.1, 0.12, 4, 8), Math.cos(a) * 4.4, 3, Math.sin(a) * 4.4))); } R.push(red(at(new THREE.TorusGeometry(4.4, 0.24, 8, 32, PI * 0.76), 0, 5, 0, 0, 0, PI / 2).applyMatrix4(M4.makeRotationY(-PI * 0.12))));
    const p = new THREE.Mesh(mergeGeometries(R), mat); p.castShadow = p.receiveShadow = true; hall.add(p); } await step(0.55);

  // who carries the balcony, in gold; muses resting on the gables over the doors, in white
  { const gm = lit(new THREE.MeshStandardMaterial({ color: new THREE.Color(1, 0.66, 0.24), metalness: 1, roughness: 0.24, envMap: around, envMapIntensity: 1.35 }), false), white = lit(new THREE.MeshStandardMaterial({ color: 0xf6efe2, roughness: 0.5, envMap: around, envMapIntensity: 0.6 }), false), [who, ...muses] = await Promise.all(['caryatid', 'muse', 'muse2'].map((s) => statue(s, { light }))), tall = PLAN.balcony - 2.2 - F - 7.2;
    { const o = many(who, gm, pillars.map(([x, z, ry]) => put(x, F + 7.2, z, ry, tall))); o.name = 'statue'; } const at = (x, z, ry, s) => new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(s * 6.6, 6.6, 6.6)).setPosition(x, PLAN.balcony + 20.4, z);
    muses.forEach((g, k) => { many(g, white, zs.flatMap((z, i) => [[-1, i], [1, i + 1]].filter(([, j]) => j % 2 === k).map(([s]) => at(s * (W - 1.9), z, -s * PI / 2, 1)))).name = 'statue'; }); }

  // chandeliers: rings of dots, drops of glass
  const lamps = [], drops = [], HANG = []; for (const x of [-24, 24]) for (let z = PLAN.back + 30; z < PLAN.front - 10; z += 45) HANG.push([x, 72, z]);
  // each a bell of strings of glass from a golden crown down to a wide ring, a bowl under it, light inside
  const rods = [], few = light ? 0.55 : 1; for (const [x, y, z] of HANG) { rods.push(gold(at(new THREE.CylinderGeometry(0.14, 0.14, 88 - y, 6), x, (y + 12 + 100) / 2, z))); const ring = (r, h, w) => rods.push(gold(at(new THREE.TorusGeometry(r, w, 8, 40), x, y + h, z, 0, 0, PI / 2)));
    ring(1.5, 11.4, 0.3); ring(2.6, 9.6, 0.22); ring(6.4, -3, 0.34); ring(5.6, -3.7, 0.2); ring(3.4, -6.7, 0.16); rods.push(gold(at(new THREE.SphereGeometry(0.9, 12, 8), x, y + 12.4, z)), gold(at(new THREE.SphereGeometry(0.7, 12, 8), x, y - 8.6, z)));
    const N = Math.round(34 * few), K = Math.round(15 * few); for (let i = 0; i < N; i++) { const a = i / N * 2 * PI; for (let k = 0; k <= K; k++) { const u = k / K, r = 1.6 + 4.7 * u ** 1.9, h = 11.2 - 14 * u; drops.push([x + Math.cos(a) * r, y + h, z + Math.sin(a) * r, 0.34 + 0.12 * u + (light ? 0.12 : 0)]); } }
    for (let q = 0; q < 6; q++) { const t = q / 6 * PI / 2, r = 6.1 * Math.cos(t), m = Math.max(4, Math.round(r * 7 * few)); for (let i = 0; i < m; i++) { const a = (i + q * 0.5) / m * 2 * PI; drops.push([x + Math.cos(a) * r, y - 3.6 - 4.7 * Math.sin(t), z + Math.sin(a) * r, 0.46]); } }
    for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; lamps.push({ p: [x + Math.cos(a) * 6.5, y - 2.2, z + Math.sin(a) * 6.5], c: [3.4, 2.7, 1.8], s: 0.8, ph: rnd() * 8, way: 0 }); } for (let i = 0; i < 8; i++) { const a = i / 8 * 2 * PI; lamps.push({ p: [x + Math.cos(a) * 2, y - 1 + (i % 4) * 2.4, z + Math.sin(a) * 2], c: [2.6, 2.1, 1.4], s: 1.7, ph: rnd() * 8, way: 0 }); } }
  hall.add(new THREE.Mesh(mergeGeometries(rods), mat)); { const g = new THREE.OctahedronGeometry(1, 0).scale(0.6, 1.3, 0.6), m = new THREE.MeshStandardMaterial({ color: 0xfff3e0, metalness: 1, roughness: 0.06, envMap: around, envMapIntensity: 2.1, flatShading: true }); many(g, m, drops.map(([x, y, z, s]) => put(x, y, z, rnd() * 6, s))); }
  for (const z of zs) for (const s of [-1, 1]) { for (const d of [-6, 6]) lamps.push({ p: [s * (W - 2), PLAN.balcony + 13, z + d], c: [2.9, 1.9, 0.9], s: 1.3, ph: 0, way: 0 }); for (const d of [-5, 0, 5]) lamps.push({ p: [s * (W - 7.6), PLAN.balcony - 1.4, z + d], c: [2.9, 1.8, 0.8], s: 0.7, ph: 0, way: 0 }); }
  const shine = createLamps(lamps); hall.add(shine);

  // the clock over the organ, in dots
  const face = []; for (let i = 0; i < 60; i++) { const a = i / 60 * 2 * PI; face.push({ p: [Math.sin(a) * 5.7, 69 + Math.cos(a) * 5.7, PLAN.back + 2.2], c: i % 5 ? [0.5, 1.1, 2.4] : [3.2, 2.2, 0.9], s: i % 5 ? 0.42 : 0.95 }); } const dial = createLamps(face), HANDS = 26, hands = createLamps(Array.from({ length: HANDS }, () => ({ p: [0, 0, 0], c: [3.2, 3.4, 4], s: 0.72 }))); hall.add(dial, hands);
  const handsTo = (left) => { const p = hands.geometry.attributes.position, m = -left / 60 * 2 * PI / 60, h = m / 12, s = -Math.ceil(left) / 60 * 2 * PI; for (let i = 0; i < HANDS; i++) { const [a, r] = i < 8 ? [h, i * 0.42] : i < 18 ? [m, (i - 8) * 0.5] : [s, (i - 18) * 0.7]; p.setXYZ(i, Math.sin(a) * r, 69 + Math.cos(a) * r, PLAN.back + 2.4 + (i > 17 ? 0.1 : 0)); } p.needsUpdate = true; };

  // flowers: along the stage, on the balconies, before the organ
  const heads = [], leaves = [], TINTS = [[0.8, 0.03, 0.03], [0.9, 0.12, 0.09], [0.95, 0.34, 0.3], [0.95, 0.72, 0.62], [0.95, 0.16, 0.01], [0.75, 0.03, 0.12]], bed = (x0, x1, y, z, w, d, high, along = 'x') => { const len = x1 - x0, k = Math.round(len * d * (light ? 0.7 : 1.5)); for (let i = 0; i < k; i++) { const u = x0 + rnd() * len, v = (rnd() - 0.5) * d, clump = 0.6 + 0.4 * Math.sin(u * 0.55) * Math.sin(u * 0.21 + 1), h = high * clump * (1 - (2 * v / d) ** 2 * 0.7) * (0.75 + 0.35 * rnd()), p = along === 'x' ? [u, y + h, z + v] : [w + v, y + h, u]; (rnd() < 0.72 ? heads : leaves).push([p, rnd() * 6, 0.85 + rnd() * 0.8, TINTS[Math.floor((Math.sin(u * 0.3) * 0.5 + 0.5) * 3 + rnd() * 3)]]); } };
  bed(-W + 2, W - 2, -1.6, PLAN.edge + 2.2, 0, 4.4, 3.4); bed(-W + 2, W - 2, -4.8, PLAN.edge + 4.2, 0, 3.4, 2.4); for (const s of [-1, 1]) bed(PLAN.back + 2, PLAN.front - 30, PLAN.balcony + 3.9, 0, s * (W - 13.4), 1.9, 2.0, 'z'); bed(-34, 34, 17.6, PLAN.back + 0.8, 0, 3, 3); bed(-W + 3, W - 3, 8.5, PLAN.back + 3, 0, 4, 3.6);
  { const Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), V = new THREE.Vector3(), petals = lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide, envMap: around, envMapIntensity: 0.7 }), false), of = (list, geo, tint) => { const o = many(geo, petals, list.map(([p, a, s]) => new THREE.Matrix4().compose(V.set(...p), Q.setFromEuler(E.set((rnd() - 0.5) * 1.3 + 0.35, a, (rnd() - 0.5) * 1.3)), S.setScalar(s)))); list.forEach((l, i) => o.setColorAt(i, new THREE.Color(...(tint ?? l[3])))); }; of(heads, flower(false)); of(leaves, flower(true), [0.09, 0.26, 0.07]); } await step(0.9);

  // chairs: golden, with red seats
  const chair = () => { const G = [red(box(2.7, 0.5, 2.5, 0, -0.25, 0)), gold(box(2.9, 0.3, 2.7, 0, -0.6, 0)), red(box(2.1, 1.7, 0.3, 0, 1.75, -1.35)), gold(box(2.7, 0.3, 0.4, 0, 2.75, -1.4))]; for (const s of [-1, 1]) G.push(gold(box(0.26, 3.4, 0.3, s * 1.25, 1.2, -1.4)), gold(at(new THREE.CylinderGeometry(0.16, 0.1, 3, 6), s * 1.2, -2, 1.1)), gold(at(new THREE.CylinderGeometry(0.16, 0.1, 3, 6), s * 1.2, -2, -1.2))); return mergeGeometries(G); };
  return { hall, uWave, chairs(seats) { const o = many(chair(), mat, seats.map((s) => { const m = put(s.p[0] - Math.sin(s.yaw) * 0.1, s.p[1] + s.h, s.p[2] - Math.cos(s.yaw) * 0.1, s.yaw, 1); return m; }), false); return o; }, shine, clock: handsTo,
    show(t, { clock = 60, glow = 1, wave = -1, house = 1 } = {}) { uHouse.value = house; shine.gain.value = glow * (1 + 0.04 * Math.sin(t * 3)); dial.beat.value = 0; handsTo(clock); uWave.value.w = wave < 0 ? -1 : wave * 95; } };
}
