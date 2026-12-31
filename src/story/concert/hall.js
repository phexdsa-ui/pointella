// The golden hall of the concert film (docs/concert-film.md): a ship's hall out in space, so its windows and its ceiling are open to the stars. One bay of the wall, drawn along both sides;
// an organ with a clock of dots over it; chandeliers of dots; masses of flowers. All built here, no files.
//   const H = await createHall(stage, root, { around, light, statues })       around: what the gold mirrors; statues: [geometry, ...] of people who carry the balcony (concert.js)
//     .show(t, { clock: seconds to midnight, glow: 1, wave: seconds since the triangle })
//     .chairs(seats)     a chair under each [{ p, yaw, h }]      PLAN  the measures
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { seeded } from '../intro/kit.js';
import { createLamps } from '../party/lamps.js';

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

// one bay of a long wall: it stands along z, its face looks to +x, the wall at x = 0
function bay() {
  const L = PLAN.bay, F = PLAN.floor, B = PLAN.balcony, turn = (g) => g.applyMatrix4(M4.makeRotationY(PI / 2)), G = [];
  // below: a panel of red silk in a golden frame, plinths for who carries the balcony
  G.push(pale(box(1, B - F, L, -0.5, (B + F) / 2, 0)), part(box(0.3, 16, 8.4, 0.1, 9, 0), RED, 0, 0.7, 5), gold(box(0.8, 0.8, 9.6, 0.3, 17.2, 0)), gold(box(0.8, 0.8, 9.6, 0.3, 0.8, 0)), gold(box(0.8, 17, 0.8, 0.3, 9, 4.6)), gold(box(0.8, 17, 0.8, 0.3, 9, -4.6)), pale(box(1.6, 2.4, L, 0.2, F + 1.2, 0)));
  for (const s of [-1, 1]) G.push(white(box(4.4, 6.6, 2.2, 8.6, F + 3.3, s * (L / 2 - 1.1))), gold(box(5, 0.7, 2.5, 8.6, F + 6.9, s * (L / 2 - 1.25))), gold(box(4.8, 0.5, 2.4, 8.6, F + 0.4, s * (L / 2 - 1.2))), gold(box(5.4, 1.6, 2.7, 8.6, B - 1.4, s * (L / 2 - 1.35)), 4));
  // the balcony
  G.push(white(box(12.6, 1.2, L, 6, B - 0.2, 0)), gold(box(1.2, 5.2, L, 12.4, B + 2.6, 0), 5.2), gold(box(1.8, 0.6, L, 12.4, B + 0.1, 0)), gold(box(1.8, 0.5, L, 12.4, B + 5.1, 0)), red(box(2.1, 0.7, L, 12.3, B + 5.6, 0)), gold(at(new THREE.SphereGeometry(1.2, 14, 10), 12.8, B + 2.6, L / 2)), gold(at(new THREE.SphereGeometry(1.2, 14, 10), 12.8, B + 2.6, -L / 2)));
  // over it: a door with a gable, half columns with golden heads
  G.push(pale(box(1, 38, L, -0.5, B + 19, 0), 12), white(box(0.8, 17, 7.2, 0.3, B + 8.5, 0)), red(box(0.9, 15, 5.4, 0.4, B + 7.5, 0)), gold(box(1, 0.7, 8.6, 0.6, B + 17.3, 0)));
  { const s = new THREE.Shape(); s.moveTo(-5, 0); s.lineTo(5, 0); s.lineTo(0, 3.6); s.closePath(); G.push(gold(at(turn(plate(s, 1.1)), 0, B + 17.8, 0), 3.4)); G.push(gold(at(new THREE.TorusGeometry(2.7, 0.35, 8, 28), 0.6, B + 26.4, 0, PI / 2)), gold(at(new THREE.CylinderGeometry(2.6, 2.6, 0.5, 26), 0.2, B + 26.4, 0, 0, PI / 2), 5.2)); }
  for (const s of [-1, 1]) G.push(white(at(new THREE.CylinderGeometry(1.25, 1.4, 27, 12, 1, false, 0, PI), 0.2, B + 14.5, s * L / 2)), gold(at(new THREE.CylinderGeometry(2.0, 1.25, 3.6, 12), 0.2, B + 29.6, s * L / 2), 2.4), gold(box(2.4, 1.2, 1.8, 0.8, B + 1.2, s * (L / 2 - 0.9))));
  // the cornice with its teeth, then the row of windows: open to space
  G.push(gold(box(4.2, 1.6, L, 1.4, 58, 0)), gold(box(3, 3, L, 0.8, 55.6, 0), 3)); for (let i = 0; i < 6; i++) G.push(gold(box(1, 1.2, 1.3, 3, 56.6, (i - 2.5) * 2.5)));
  { const s = rect(L, 34, 58.6); s.holes.push(arch(8.4, 24, 63)); G.push(pale(at(turn(plate(s, 1)), -1, 0, 0), 12)); const e = arch(9.8, 25, 62.6, new THREE.Shape()); e.holes.push(arch(8.2, 23.8, 63.2)); G.push(gold(at(turn(plate(e, 1.4)), -0.4, 0, 0))); G.push(gold(box(0.5, 24, 0.4, -0.4, 75, 0)), gold(box(0.5, 0.4, 8.4, -0.4, 72, 0)), gold(box(0.5, 0.4, 8.4, -0.4, 81.6, 0))); G.push(gold(at(new THREE.SphereGeometry(1.3, 12, 8), 0.8, 88, 0))); for (const q of [-1, 1]) G.push(gold(box(1.4, 28, 1.2, 0.4, 74, q * (L / 2 - 0.6)), 2.4)); }
  G.push(gold(box(6, 3.4, L, 2.2, 92.6, 0), 3.4), gold(box(9, 2.6, L, 3.6, 95.6, 0), 2.6));
  return mergeGeometries(G);
}
// one bay of the ceiling: beams and three oval windows
function ceiling() {
  const L = PLAN.bay, W = PLAN.wide * 2, Y = PLAN.top, G = [gold(box(W, 3, 2.4, 0, Y - 2, L / 2), 3), gold(box(W, 0.8, 3.4, 0, Y - 3.6, L / 2))], lie = (g, x, y) => g.applyMatrix4(M4.makeRotationX(PI / 2)).applyMatrix4(M4.makeTranslation(x, y, 0));
  for (const x of [-18.4, 18.4, -50, 50]) G.push(gold(box(2.6, 3, L, x, Y - 2, 0), 3), gold(at(new THREE.SphereGeometry(1.9, 14, 8), x, Y - 3.8, L / 2)));
  for (const [x, w] of [[0, 34.2], [-34.2, 29], [34.2, 29]]) { const s = rect(w, 13, -6.5), o = new THREE.Path(); o.absellipse(0, 0, w * 0.43, 5.3, 0, 2 * PI, true); s.holes.push(o); G.push(lie(pale(plate(s, 0.8)), x, Y - 0.6)); const f = new THREE.Shape(); f.absellipse(0, 0, w * 0.45, 5.9, 0, 2 * PI); const h = new THREE.Path(); h.absellipse(0, 0, w * 0.425, 5.1, 0, 2 * PI, true); f.holes.push(h); G.push(gold(lie(plate(f, 1.2), x, Y - 0.7))); for (const a of [-1, 1]) for (const b of [-1, 1]) G.push(gold(at(new THREE.SphereGeometry(1.0, 10, 6), x + a * w * 0.44, Y - 1.2, b * 5.2))); }
  return mergeGeometries(G);
}
function endWall(organ) { // looks to +z at z = 0
  const G = [], W = PLAN.wide * 2, F = PLAN.floor, s = rect(W, 100 - F, F), pipes = []; if (organ) { s.holes.push(arch(70, 76, 10)); } G.push(pale(at(plate(s, 1.2), 0, 0, -1.2), 12), gold(box(W, 3, 3, 0, 55.6, 0.8), 3), gold(box(W, 1.6, 4.2, 0, 58, 1.4)), gold(box(W, 3.4, 6, 0, 92.6, 2.2), 3.4), gold(box(W, 2.6, 9, 0, 95.6, 3.6), 2.6));
  if (organ) { const e = arch(74, 78, 9.4, new THREE.Shape()); e.holes.push(arch(69.4, 75.6, 9.8)); G.push(gold(at(plate(e, 1.8), 0, 0, -0.5), 3));
    G.push(white(box(70, 8, 7, 0, 13, -5), 8), gold(box(72, 1.4, 8.4, 0, 17.4, -5)), red(at(new THREE.PlaneGeometry(110, 100), 0, 44, -11)), gold(box(72, 1.2, 1, 0, 9.6, 0.4)));
    // towers of pipes: tall ones outside and in the middle
    const towers = [[-27, 7, 40, 1], [-14.5, 8, 26, -1], [0, 9, 36, 1], [14.5, 8, 26, -1], [27, 7, 40, 1]]; for (const [x, n, high, up] of towers) { for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) / ((n - 1) / 2), h = high * (1 - 0.24 * u * u * up - (up < 0 ? 0.12 * (1 - u * u) : 0)), r = 0.72, X = x + u * (n - 1) * 0.76, Z = -5 + (up > 0 ? 2.4 * Math.sqrt(1 - u * u * 0.8) : 0.4); pipes.push(gold(at(new THREE.CylinderGeometry(r, r, h, 14, 1), X, 20 + h / 2, Z), 0, 0.22), gold(at(new THREE.CylinderGeometry(r, 0.2, 2.6, 14), X, 18.8, Z), 0, 0.22), part(box(0.7, 1, 0.3, X, 22.6, Z + r * 0.92), [0.04, 0.02, 0.01], 0, 0.9)); } const w = n * 1.6 + 1.4, y = 20 + high + (up > 0 ? 1.2 : -1.6); G.push(white(box(1.3, high + 5, 5, x - w / 2, 20 + high / 2, -5)), white(box(1.3, high + 5, 5, x + w / 2, 20 + high / 2, -5)), gold(box(w + 2.4, 1.6, 6.4, x, y, -5), 1.6), gold(box(w + 0.4, 1, 5, x, 18.6, -4.6)), gold(at(new THREE.SphereGeometry(1.5, 14, 10), x - w / 2, y + 2, -4)), gold(at(new THREE.SphereGeometry(1.5, 14, 10), x + w / 2, y + 2, -4))); }
    G.push(...pipes, gold(at(new THREE.TorusGeometry(8.4, 0.9, 12, 48), 0, 69, 1)), gold(at(new THREE.TorusGeometry(6.9, 0.25, 8, 48), 0, 69, 1.4)), part(at(new THREE.CylinderGeometry(8.4, 8.4, 0.6, 48), 0, 69, 0.4, 0, 0, PI / 2), [0.012, 0.03, 0.10], 0.2, 0.3)); for (let i = 0; i < 16; i++) { const a = i / 16 * 2 * PI; G.push(gold(at(new THREE.SphereGeometry(i % 2 ? 0.8 : 1.3, 10, 8), Math.cos(a) * 9.8, 69 + Math.sin(a) * 9.8, 0.8))); }
  } else G.push(white(box(W, 1.2, 14, 0, PLAN.balcony - 0.2, 7)), gold(box(W, 5.2, 1.2, 0, PLAN.balcony + 2.6, 14), 5.2), red(box(W, 0.7, 2, 0, PLAN.balcony + 5.6, 14)), red(box(W - 20, 20, 0.4, 0, 8, 0.2)));
  return mergeGeometries(G);
}
// a flower: five petals and a heart, or a leaf
function flower(leaf) {
  const P = [], C = [], tri = (a, b, c, k, l, m) => { P.push(...a, ...b, ...c); C.push(k, k, k, l, l, l, m, m, m); }; if (leaf) { for (const s of [-1, 1]) { tri([0, 0, 0], [s * 0.32, 0.5, 0.1], [0, 0.5, 0.0], 0.5, 0.9, 0.7); tri([0, 0.5, 0], [s * 0.32, 0.5, 0.1], [0, 1.25, 0.25], 0.7, 0.9, 1); } } else for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 6; i++) { const a = (i + ring * 0.5) / 6 * 2 * PI, r = ring ? 0.36 : 0.62, y = ring ? 0.42 : 0.2, q = (b, R, Y) => [Math.cos(b) * R, Y, Math.sin(b) * R]; tri(q(a, 0.05, 0.1), q(a - 0.55, r * 0.8, y), q(a + 0.55, r * 0.8, y), 0.35, 0.85, 0.85); tri(q(a - 0.55, r * 0.8, y), q(a, r * 1.15, y * 1.15), q(a + 0.55, r * 0.8, y), 0.85, 1.1, 0.85); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals(); return g;
}

export async function createHall(stage, root, { around, light = false, statues = [], step = async () => {} }) {
  const rnd = seeded(1867), deco = ornament(), W = PLAN.wide, F = PLAN.floor, L = PLAN.bay, n = Math.round((PLAN.front - PLAN.back) / L), hall = new THREE.Group(); root.add(hall);
  const uWave = { value: new THREE.Vector4(0, 8, -60, -1) }; // where the triangle rang, and how far its light has come
  const mat = new THREE.MeshStandardMaterial({ map: deco, bumpMap: deco, bumpScale: 2.4, vertexColors: true, metalness: 1, roughness: 1, envMap: around, envMapIntensity: 1, side: THREE.DoubleSide });
  const uHouse = { value: 1 }, lit = (m, mr = true) => { m.onBeforeCompile = (s) => { s.uniforms.uWave = uWave; s.uniforms.uHouse = uHouse; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${mr ? 'attribute vec2 aMR; varying vec2 vMR;' : ''} varying vec3 vPlace;`).replace('#include <project_vertex>', `#include <project_vertex>\n${mr ? 'vMR = aMR;' : ''} { vec4 q = vec4(transformed, 1.0);\n#ifdef USE_INSTANCING\nq = instanceMatrix * q;\n#endif\nvPlace = (modelMatrix * q).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${mr ? 'varying vec2 vMR;' : ''} varying vec3 vPlace; uniform vec4 uWave; uniform float uHouse;`).replace('#include <opaque_fragment>', `{ float x = abs(vPlace.x), y = vPlace.y; float under = smoothstep(${W - 15}.0, ${W - 2}.0, x) * smoothstep(23.0, 21.0, y) * mix(0.35, 0.72, smoothstep(22.0, -2.0, y)), up = 0.34 * smoothstep(52.0, 99.0, y), low = 0.25 * smoothstep(3.0, -5.0, y) * step(19.0, vPlace.z), away = (1.0 - uHouse) * smoothstep(12.0, 60.0, vPlace.z + y * 0.35); outgoingLight = (outgoingLight - totalEmissiveRadiance) * (1.0 - under) * (1.0 - up) * (1.0 - low) * (1.0 - away) + totalEmissiveRadiance; }
#include <opaque_fragment>`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float d = distance(vPlace, uWave.xyz), k = uWave.w < 0.0 ? 0.0 : exp(-pow((d - uWave.w) / 7.0, 2.0)) * exp(-uWave.w * 0.006) + 0.25 * exp(-pow(max(0.0, uWave.w - d) / 40.0, 2.0)) * step(d, uWave.w) * exp(-uWave.w * 0.012); totalEmissiveRadiance += diffuseColor.rgb * k * vec3(2.2, 1.9, 1.5); }');
    if (mr) s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'float high = texture2D(map, vMapUv).r; diffuseColor.rgb *= mix(0.86 + 0.16 * smoothstep(0.2, 0.9, high), 0.34 + 0.72 * smoothstep(0.12, 0.9, high), vMR.x);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(vMR.y + 0.25 * (1.0 - high) * vMR.x, 0.05, 1.0);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vMR.x;'); }; m.customProgramCacheKey = () => `hall${mr}`; return m; }; lit(mat);
  const many = (geo, m, places, cast = false) => { const o = new THREE.InstancedMesh(geo, m, places.length); places.forEach((p, i) => o.setMatrixAt(i, p)); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = cast; hall.add(o); return o; }, put = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().makeRotationY(ry).scale(new THREE.Vector3(s, s, s)).setPosition(x, y, z), zs = Array.from({ length: n }, (_, i) => PLAN.back + (i + 0.5) * L);
  const wall = bay(); many(wall, mat, zs.flatMap((z) => [put(-W, 0, z), put(W, 0, z, PI)])); await step(0.2); many(ceiling(), mat, zs.map((z) => put(0, 0, z)));
  { const o = new THREE.Mesh(endWall(true), mat), b = new THREE.Mesh(endWall(false), mat); o.position.z = PLAN.back; b.position.z = PLAN.front; b.rotation.y = PI; o.receiveShadow = true; hall.add(o, b); } await step(0.4);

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

  // who carries the balcony, in gold
  if (statues.length) { const gm = lit(new THREE.MeshStandardMaterial({ color: new THREE.Color(...GOLD), metalness: 0.92, roughness: 0.34, envMap: around, envMapIntensity: 1.05 }), false), all = Array.from({ length: n + 1 }, (_, i) => PLAN.back + i * L).slice(1, -1).flatMap((z, i) => [[-W + 8.6, z, PI / 2, i], [W - 8.6, z, -PI / 2, i + 1]]); statues.forEach((g, k) => { const mine = all.filter((a) => a[3] % statues.length === k); if (mine.length) many(g, gm, mine.map(([x, z, ry]) => put(x, F + 7.2, z, ry, (PLAN.balcony - 2.2 - F - 7.2) / g.userData.high)), false); }); }

  // chandeliers: rings of dots, drops of glass
  const lamps = [], drops = [], HANG = []; for (const x of [-24, 24]) for (let z = PLAN.back + 30; z < PLAN.front - 10; z += 45) HANG.push([x, 72, z]);
  const rods = []; for (const [x, y, z] of HANG) { rods.push(gold(at(new THREE.CylinderGeometry(0.16, 0.16, 100 - y, 6), x, (y + 100) / 2, z)), gold(at(new THREE.SphereGeometry(1.5, 14, 10), x, y - 0.5, z)), gold(at(new THREE.SphereGeometry(1.1, 12, 8), x, y - 7.6, z))); for (const [r, h, k] of [[9.4, -2.4, 40], [6.6, 0.8, 26], [3.6, 3.6, 14]]) { rods.push(gold(at(new THREE.TorusGeometry(r, 0.18, 6, 40), x, y + h - 0.8, z, 0, 0, PI / 2))); for (let i = 0; i < k; i++) { const a = i / k * 2 * PI; lamps.push({ p: [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r], c: [3.4, 2.3, 1.15], s: 1.25, ph: rnd() * 8, way: 0 }); drops.push([x + Math.cos(a + 0.08) * r, y + h - 1.9, z + Math.sin(a + 0.08) * r, 0.42]); } } for (let i = 0; i < 70; i++) { const k = (i % 10) / 10, a = Math.floor(i / 10) / 7 * 2 * PI + k, r = 9 * Math.cos(k * PI / 2) + 0.5; drops.push([x + Math.cos(a) * r, y - 3.4 - 4.6 * Math.sin(k * PI / 2), z + Math.sin(a) * r, 0.4]); } }
  hall.add(new THREE.Mesh(mergeGeometries(rods), mat)); { const g = new THREE.OctahedronGeometry(1, 0).scale(0.6, 1.3, 0.6), m = new THREE.MeshStandardMaterial({ color: 0xfff3e0, metalness: 1, roughness: 0.06, envMap: around, envMapIntensity: 2.1, flatShading: true }); many(g, m, drops.map(([x, y, z, s]) => put(x, y, z, rnd() * 6, s))); }
  for (const z of zs) for (const s of [-1, 1]) for (const d of [-1.2, 0, 1.2]) lamps.push({ p: [s * (W - 14.2), PLAN.balcony + 7.4 + (d ? 0 : 0.8), z + d], c: [2.9, 1.8, 0.8], s: 0.85, ph: 0, way: 0 });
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
  // the same wall once more, looking out: what the house is from space
  const facade = new THREE.Group(); { const o = new THREE.InstancedMesh(wall, mat, zs.length * 2 + 14); let k = 0; for (const z of zs) { o.setMatrixAt(k++, put(-W - 3, 0, z, PI)); o.setMatrixAt(k++, put(W + 3, 0, z)); } for (let i = 0; i < 7; i++) for (const e of [-1, 1]) o.setMatrixAt(k++, put((i - 3) * L * 1.09, 0, e < 0 ? PLAN.back - 13 : PLAN.front + 3, e < 0 ? PI / 2 : -PI / 2)); o.frustumCulled = false; facade.add(o); }
  return { hall, facade, uWave, chairs(seats) { const o = many(chair(), mat, seats.map((s) => { const m = put(s.p[0] - Math.sin(s.yaw) * 0.1, s.p[1] + s.h, s.p[2] - Math.cos(s.yaw) * 0.1, s.yaw, 1); return m; }), false); return o; }, shine, clock: handsTo,
    show(t, { clock = 60, glow = 1, wave = -1, house = 1 } = {}) { uHouse.value = house; shine.gain.value = glow * (1 + 0.04 * Math.sin(t * 3)); dial.beat.value = 0; handsTo(clock); uWave.value.w = wave < 0 ? -1 : wave * 95; } };
}
