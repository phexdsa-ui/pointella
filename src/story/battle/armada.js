// The ship battle of the opening film (docs/opening-film.md): two fleets, one small ship we stay with, until it is the last.
//   const armada = await createArmada(stage, { people, lights, film, step })   what the film (../film.js) already has
//     .view({ id }, at, faces, change)   one of its moments at its second `at`; change(v): another camera or film      .hide()
//     .sets.battle.chapters              fleet (ours, under way), arrive (theirs jump in), line (both face each other), clash, after (the wrecks), leave (theirs jump away); and those of scenes.js
// Ours is Terran and blue and always flies to the right (+x), theirs is Thorn and red and flies to the left: so everybody knows who is who.
// Everything follows from the time. Ships are the battle map's light models, one drawing for all of a kind; nose +x, half their length 1.
import * as THREE from 'three';
import { loadPiece } from '../../../games/race/models.js';
import { readShip } from '../../../games/lms/ship-art.js';
import { PLANET, heavens, sun, world } from '../intro/space.js';
import { createScenes } from './scenes.js';
import { bake, clamp, createFlashes, createSparks, ease, hold, mix, SCALE, seeded, span } from '../intro/kit.js';

const OURS = [0.5, 1.5, 4.2], THEIRS = [4.6, 0.55, 0.16], SKY = 'vec4 paint(vec3 w) { float a = fbm(w * 1.7 + 11.0), b = fbm(w * 2.9 + a * 2.0 + 2.0), d = fbm(w * 6.0 + b * 2.0), k = smoothstep(0.38, 0.82, b), s = smoothstep(-0.55, 0.55, w.x + (a - 0.5) * 0.7); vec3 cold = vec3(0.03, 0.08, 0.26), hot = vec3(0.34, 0.045, 0.03); return vec4(vec3(0.0016, 0.002, 0.005) + mix(cold, hot, s) * (k * k * 0.8 + pow(k * smoothstep(0.42, 0.75, d), 3.0) * 1.6), 1.0); }';
const KINDS = { // id, how many, half its length, engine length
  ours: [['dart', 230, 1.6, 7], ['slim-destroyer', 46, 5.5, 15], ['heavy-cruiser', 22, 10, 20], ['mothership', 3, 44, 40]],
  theirs: [['thorn-dart', 330, 1.7, 7], ['thorn-destroyer', 60, 6, 15], ['thorn-cruiser', 30, 11, 20], ['thorn-mothership', 3, 50, 40]],
};
const VS = 'attribute vec2 aHow; varying vec2 vUv, vHow; varying vec3 vN, vW; void main() { mat4 m = modelMatrix * instanceMatrix; vec4 w = m * vec4(position.xyz, 1.0); vUv = uv; vHow = aHow; vN = mat3(m) * normal.xyz; vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
const FS = `uniform sampler2D uMap; uniform vec3 uTeam, uSun, uRim, uKey; varying vec2 vUv, vHow; varying vec3 vN, vW; // vHow: burnt out 0 to 1, white hot
  float h3(vec3 p) { return fract(sin(dot(floor(p), vec3(12.9, 78.2, 37.7))) * 43758.5); }
  void main() { vec3 s = texture2D(uMap, vUv).rgb, c = pow(s, vec3(2.2)), n = normalize(vN), e = normalize(cameraPosition - vW); if (dot(n, e) < 0.0) n = -n;
    float d = max(0.0, dot(n, uSun)), sp = pow(max(0.0, dot(n, normalize(uSun + e))), 36.0), side = pow(1.0 - max(0.0, dot(n, e)), 3.0), glow = smoothstep(0.42, 0.7, dot(s, vec3(0.3, 0.59, 0.11))) * smoothstep(0.07, 0.19, s.b - s.r);
    vec3 r = uKey * (c * (0.07 + 2.1 * d) + sp * 0.35) + side * uRim; r = mix(r, uTeam * 2.4, glow * (1.0 - vHow.x)); r = mix(r, r * 0.3, vHow.x); r += vec3(3.0, 0.7, 0.12) * vHow.x * step(0.992, h3(vW * 2.6)) * 0.8; r += vec3(5.0, 2.4, 1.0) * vHow.y;
    gl_FragColor = vec4(mix(r, vec3(0.006, 0.007, 0.012), 1.0 - exp(-length(cameraPosition - vW) * 0.0016)), 1.0); }`;

async function light(id, lod) { // the model with fewer triangles for the crowd
  const p = await loadPiece(id); if (!lod) return p; const s = readShip(await (await fetch(new URL(`../../ships/game/${id}.bin`, import.meta.url))).arrayBuffer()), g = p.geometry.clone(), L = s.lods[lod]; g.setIndex(new THREE.BufferAttribute(s.index.slice(L.from, L.from + L.n), 1)); return { ...p, geometry: g };
}

export async function createArmada(stage, { people, lights, film, step = async () => {} }) {
  const { scene, cam, three } = stage, root = new THREE.Group(), rnd = seeded(77); scene.add(root);
  const sparks = createSparks(scene, 2600), flashes = createFlashes(scene, 70), look = new THREE.Vector3(), size = new THREE.Vector2();
  await step(0.05); const sky = heavens(root, rnd), planet = world(bake(three, 4096, 2048, PLANET, THREE.UnsignedByteType).texture); sky.material.uniforms.tSky.value = bake(three, 1024, 512, SKY).texture; root.add(planet);
  const uKey = { value: new THREE.Vector3(1, 0.95, 0.88) }, uSun = { value: sun.clone() }, uTime = { value: 0 }, o = new THREE.Object3D(), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), a = new THREE.Vector3(), b = new THREE.Vector3(), one = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0), white = new THREE.Color(), NONE = new THREE.Matrix4().makeScale(0, 0, 0);
  // ---- the fleets: every ship { side, kind, i, size, slot (its place in the formation), at (where it is now), way, on }
  const all = [], groups = []; o.rotation.order = 'YZX';
  const flameGeo = (() => { const p = new THREE.PlaneGeometry(1, 1); p.translate(-0.5, 0, 0); const r = p.clone(); r.rotateX(Math.PI / 2); const g = new THREE.BufferGeometry(), pos = [...p.attributes.position.array, ...r.attributes.position.array], uv = [...p.attributes.uv.array, ...r.attributes.uv.array], ix = [...p.index.array, ...[...p.index.array].map((k) => k + 4)]; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); return g; })();
  const flameMat = (c) => new THREE.ShaderMaterial({ uniforms: { uCol: { value: new THREE.Vector3(...c) }, uTime }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uCol; uniform float uTime; varying vec2 vUv; void main() { float y = abs(vUv.y * 2.0 - 1.0), x = vUv.x, w = mix(0.25, 1.0, x), k = exp(-y * y / (w * w) * 7.0) * x * x * (0.85 + 0.15 * sin(uTime * 60.0 + x * 20.0)); gl_FragColor = vec4(mix(uCol, vec3(5.0), pow(x, 8.0) * exp(-y * y * 40.0)) * k * (1.0 - smoothstep(0.96, 1.0, x)), 1.0); }' });
  let made = 0; for (const [side, kinds] of Object.entries(KINDS)) for (const [id, n, big, long] of kinds) {
    const p = await light(id, n > 5 ? 1 : 0), g = p.geometry.clone(), how = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2); g.setAttribute('aHow', how); const mine = side === 'ours';
    const mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ uniforms: { uMap: { value: p.map }, uTeam: { value: new THREE.Vector3(...(mine ? [0.3, 0.75, 1.9] : [2.4, 0.35, 0.12])) }, uSun, uKey, uRim: { value: new THREE.Vector3(...(mine ? [0.04, 0.1, 0.28] : [0.32, 0.05, 0.03])) } }, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide }), n), fire = new THREE.InstancedMesh(flameGeo, flameMat(mine ? OURS : THEIRS), n);
    mesh.frustumCulled = fire.frustumCulled = false; root.add(mesh, fire); const G = { side, id, mesh, fire, how, big, long, ships: [] }; groups.push(G);
    for (let i = 0; i < n; i++) { const s = { side, id, i, size: big, at: [0, 0, 0], way: [mine ? 1 : -1, 0, 0], roll: 0, on: true, burnt: 0, hot: 0, power: 1, seed: rnd() * 100, r: [rnd(), rnd(), rnd(), rnd()] }; G.ships.push(s); all.push(s); }
    await step(0.1 + 0.85 * ++made / 8);
  }
  const of = (side, id) => groups.find((g) => g.side === side && (!id || g.id === id)).ships, darts = { ours: of('ours', 'dart'), theirs: of('theirs', 'thorn-dart') }, hero = darts.ours[0];
  // a formation: motherships in the middle, big ones round them, darts in wings of five ahead and all round. x: how far behind the front (0 and more)
  for (const side of ['ours', 'theirs']) for (const G of groups.filter((g) => g.side === side)) G.ships.forEach((s, i) => {
    const [u, v, w, k] = s.r, n = G.ships.length;
    if (s.size > 40) s.slot = [[95, -6, -62], [120, 34, 40], [135, -40, 96]][i]; else if (s.size > 8) s.slot = [30 + u * 110, (v - 0.5) * 86, -110 + (i + w) / n * 230]; else if (s.size > 4) s.slot = [14 + u * 100, (v - 0.5) * 92, -120 + (i + w) / n * 250];
    else { const wing = Math.floor(i / 5), j = i % 5, c = seeded(wing * 31 + 7 + (side === 'ours' ? 0 : 1000)); c(); s.wing = wing; const p = [c() * 90, (c() - 0.5) * 84, (c() - 0.5) * 230], d = Math.ceil(j / 2), e = j % 2 ? 1 : -1; s.slot = [p[0] + d * 4.2, p[1] + d * 0.9, p[2] + e * d * 4.4]; }
  });
  hero.slot = [0, 0, 0]; for (const s of darts.ours.slice(1)) if (Math.abs(s.slot[1]) < 9 && Math.abs(s.slot[2]) < 12) s.slot[1] += 16 * Math.sign(s.slot[1] || 1); for (const s of all) if (s.side === 'ours' && s.size > 4 && Math.abs(s.slot[1]) < s.size + 9 && Math.abs(s.slot[2]) < s.size + 12) s.slot[2] += (s.size + 26) * Math.sign(s.slot[2] || 1);

  function lay() { // the list of ships into the drawings
    for (const G of groups) { G.ships.forEach((s, i) => { if (!s.on) { G.mesh.setMatrixAt(i, NONE); G.fire.setMatrixAt(i, NONE); return; }
      const [x, y, z] = s.way, l = Math.hypot(x, y, z) || 1; o.position.set(...s.at); o.rotation.set(s.roll, Math.atan2(-z, x), Math.asin(clamp(y / l, -1, 1))); o.scale.set(s.size * (s.long ?? 1), s.size, s.size); o.updateMatrix(); G.mesh.setMatrixAt(i, o.matrix); G.how.setXY(i, s.burnt, s.hot);
      if (s.power < 0.01) { G.fire.setMatrixAt(i, NONE); return; } const slim = s.size > 40 ? 0.13 : s.size > 4 ? 0.34 : 0.62; o.scale.set(G.long * s.power * (0.9 + 0.1 * Math.sin(uTime.value * 31 + s.seed)), s.size * slim, s.size * slim); a.set(-0.82 * s.size, 0, 0).applyQuaternion(o.quaternion); o.position.add(a); o.updateMatrix(); G.fire.setMatrixAt(i, o.matrix); }); G.mesh.instanceMatrix.needsUpdate = G.fire.instanceMatrix.needsUpdate = G.how.needsUpdate = true; }
  }
  const clear = () => { for (const s of all) Object.assign(s, { on: true, burnt: 0, hot: 0, power: 1, roll: 0, long: 1, way: [s.side === 'ours' ? 1 : -1, 0, 0] }); };
  const bob = (s, t, k = 1) => [Math.sin(t * 0.5 + s.seed) * 0.5 * k, Math.sin(t * 0.7 + s.seed * 2) * 0.6 * k, Math.cos(t * 0.6 + s.seed) * 0.5 * k];
  const formed = (s, t, front) => { const d = s.side === 'ours' ? 1 : -1, w = bob(s, t, s.size > 4 ? 0.4 : 1); s.at = [d * (front - s.slot[0]) + w[0], s.slot[1] + w[1], s.slot[2] + w[2]]; s.roll = Math.sin(t * 0.6 + s.seed) * (s.size > 4 ? 0.02 : 0.12); };

  // ---- dust and rocks that run past, shots, beams
  const boxes = (n, w, h, l) => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(l, h, w), new THREE.MeshBasicMaterial({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), n); m.frustumCulled = false; for (let i = 0; i < n; i++) m.setColorAt(i, white); root.add(m); return m; };
  const dust = boxes(240, 0.05, 0.05, 1), dustAt = Array.from({ length: 240 }, () => [rnd() * 200, (rnd() - 0.5) * 80, (rnd() - 0.5) * 120]), bolts = boxes(260, 0.17, 0.17, 1), list = [];
  const stream = (t, speed, long, k = 1, near = [0, 0, 0]) => { dustAt.forEach(([x, y, z], i) => { a.set(near[0] + 100 - ((x + t * speed) % 200), near[1] + y, near[2] + z); dust.setMatrixAt(i, k ? m4.compose(a, q.identity(), one.set(long, 1, 1)) : NONE); dust.setColorAt(i, white.setRGB(0.2 * k, 0.26 * k, 0.42 * k)); }); dust.instanceMatrix.needsUpdate = dust.instanceColor.needsUpdate = true; };
  let nb = 0; const bolt = (p, r, long, wide, c) => { if (nb >= 260) return; a.set(...p); b.set(...r).sub(a).normalize(); bolts.setMatrixAt(nb, m4.compose(a, q.setFromUnitVectors(X, b), one.set(long, wide, wide))); bolts.setColorAt(nb++, white.setRGB(...c)); };
  const boltsDone = () => { for (let i = nb; i < 260; i++) bolts.setMatrixAt(i, NONE); bolts.instanceMatrix.needsUpdate = bolts.instanceColor.needsUpdate = true; nb = 0; };
  const FILM = { reach: 60, blur: 0.004, glow: 0.1, from: 1, light: 0.95, tint: [1, 1, 1], pale: 0.12, dark: 0.55, grain: 0.03, shade: [0.0006, 0.001, 0.0022] };
  const begin = (t, key = 1) => { uTime.value = t; list.length = 0; clear(); uKey.value.set(1, 0.95, 0.88).multiplyScalar(key); planet.visible = false; };
  const boom = (p, s, size, cool = false) => { if (s < 0 || s > 1.7) return; list.push({ p, size: size * (0.45 + 0.75 * (1 - Math.exp(-s * 3))), k: Math.exp(-s * 2.1) * 1.4, colour: cool ? [2, 3, 5] : [5, 2.5, 1], fire: s + 0.05 }, { p, size: size * 1.5, k: Math.exp(-s * 8), colour: [4, 2.8, 1.7] }); };

  // ---- ours, under way
  const fleet = { hits: [], enter() { sparks.clear(); }, at(t) {
    begin(t); planet.visible = true; planet.position.set(150, -470, -330); planet.rotation.set(0.3, 0.4 + t * 0.004, 0.25); for (const s of all) if (s.side === 'ours') formed(s, t, 0); else s.on = false; hero.at = [0, 0, 0]; hero.roll = Math.sin(t * 0.7) * 0.08; stream(t, 46, 2.2, 0.7); const h = hold(t, 0.4);
    return { eye: [-7 + h[0], 2 + h[1], 6], look: [2, 0.3, 0], fov: 34, focus: 14, film: FILM, turn: -1.5, faces: {} }; } };

  // ---- theirs jump in, row by row
  const inAt = (s) => (s.size > 40 ? 2.0 + s.i * 0.35 : 0.25 + s.r[3] * 2.6 + (s.size > 4 ? 0.5 : 0));
  const arrive = { hits: [2, 2.35, 2.7].map((t) => ({ t, kind: 'land', power: 2 })), enter() { sparks.clear(); }, at(t) {
    begin(t, 0.75); stream(t, 6, 0.6, 0.35); for (const s of all) { if (s.side === 'ours') { s.on = false; continue; } formed(s, t, -10); const u = t - inAt(s), k = clamp(u / 0.16); s.on = u > 0; s.at[0] += (1 - ease(k)) * 420; s.long = 1 + (1 - k) * (s.size > 40 ? 1.5 : 12); s.hot = Math.exp(-u * 7) * 0.35; if (u > 0 && u < 0.7 && (s.size > 4 || s.i % 6 === 0)) list.push({ p: s.at, size: s.size * (s.size > 40 ? 1.1 : 2.6) * Math.exp(-u * 3), k: Math.exp(-u * 6), colour: [6, 1.6, 0.8], hard: 1 }); }
    const h = hold(t, 0.8 + 3 * Math.exp(-Math.max(0, t - 2) * 2) * (t > 2)); return { eye: [-58 + h[0], -13 + h[1], 34], look: [60, 6, -8], fov: 50, focus: 900, film: { ...FILM, glow: 0.13 }, faces: {} }; } };

  // ---- both, face to face
  const line = { hits: [], enter() { sparks.clear(); }, at(t) {
    begin(t, 0.8); planet.visible = true; planet.position.set(0, -500, -260); planet.rotation.set(0.3, 1.2, 0.25); for (const s of all) formed(s, t, -34 + t * 1.6); hero.at = [-(34 - t * 1.6), 0, 0]; stream(t, 0, 0.4, 0.25); const h = hold(t, 0.5); return { eye: [h[0], 7 + h[1], 150], look: [0, 1, 0], fov: 34, focus: 900, film: FILM, faces: {} }; } };

  // ---- the fight: the big ones lie broadside, the darts run through between them
  const LONG = 15, shots = [], blasts = [], doom = new Map(), BIG = 11; { const r = seeded(909); for (let i = 0; i < 46; i++) { const mine = r() < 0.55, pool = mine ? darts.ours : darts.theirs, s = pool[1 + Math.floor(r() * (pool.length - 1))]; if (!doom.has(s)) doom.set(s, 0.3 + i * 0.3 + r() * 0.2); } for (const [i, G] of [of('ours', 'heavy-cruiser'), of('theirs', 'thorn-cruiser'), of('ours', 'slim-destroyer'), of('theirs', 'thorn-destroyer')].entries()) for (let k = 0; k < 5; k++) doom.set(G[k * 2], 1.6 + k * 2.3 + i * 0.45);
    for (let i = 0; i < 620; i++) { const mine = r() < 0.5, pick = (side) => all.filter((s) => s.side === side)[Math.floor(r() * (side === 'ours' ? 301 : 423))]; shots.push({ t: r() * LONG, from: pick(mine ? 'ours' : 'theirs'), to: pick(mine ? 'theirs' : 'ours'), mine, miss: [(r() - 0.5) * 8, (r() - 0.5) * 7, (r() - 0.5) * 8], beam: r() < 0.16 }); } }
  const MUM = of('ours', 'mothership')[0], mumAt = [-20, 5, -84]; for (let i = 0; i < 15; i++) blasts.push({ t: BIG - 2.4 + i * 0.17, p: [mumAt[0] + (rnd() - 0.5) * 66, mumAt[1] + (rnd() - 0.5) * 12, mumAt[2] + 24 + rnd() * 8], size: 5 + rnd() * 6 }); blasts.push({ t: BIG, p: [mumAt[0] + 8, mumAt[1] + 6, mumAt[2] + 22], size: 44 }, { t: BIG + 0.35, p: [mumAt[0] - 22, mumAt[1] + 3, mumAt[2] + 6], size: 30 }, { t: BIG + 0.6, p: [mumAt[0] + 30, mumAt[1] - 3, mumAt[2] + 6], size: 26 });
  const heroPath = (t) => [-46 + t * 7.2, 3 * Math.sin(t * 0.9), 6 * Math.sin(t * 0.62 + 0.6)];
  function fly(s, t) { const d = s.side === 'ours' ? 1 : -1, [u, v, w, k] = s.r;
    if (s === hero) { const p = heroPath(t), n = heroPath(t + 0.05); s.at = p; s.way = n.map((x, i) => x - p[i]); s.roll = -Math.cos(t * 0.62 + 0.6) * 0.9; return; }
    if (s.size > 40) { s.at = s === MUM ? [mumAt[0] + t * 0.3, mumAt[1], mumAt[2]] : [d * -(70 + s.i * 34), (s.i - 1) * 42 + 8 * d, -70 - s.i * 46]; return; }
    if (s.size > 4) { s.at = [d * (-14 - u * 70 + t * 2.2), (v - 0.5) * 80, -10 - w * 110]; s.way = [d, 0, (k - 0.5) * 0.5]; s.roll = d * 0.08; return; }
    const speed = 26 + k * 16, lap = 250, x = ((u * lap + (s.wing % 7) * 9 + t * speed) % lap) - lap / 2, e = 7 + v * 9, f = 0.5 + w * 0.7, ph = s.wing * 1.7, y0 = (seeded(s.wing + 3)() - 0.5) * 70, z0 = -70 + ((s.wing * 37) % 100), j = s.i % 5; s.at = [d * x, y0 + e * Math.sin(t * f + ph) + j * 1.2, z0 + e * Math.cos(t * f * 0.8 + ph) + j * 3.4]; s.way = [d * speed, e * f * Math.cos(t * f + ph), -e * f * 0.8 * Math.sin(t * f * 0.8 + ph)]; s.roll = s.way[2] * 0.09 * d; }
  const clash = { hits: [...blasts.filter((x) => x.size > 20).map((x) => ({ t: x.t, kind: 'land', power: 2 }))],
    enter() { sparks.clear(); for (const [s, t] of doom) { fly(s, t); sparks.burst({ t, p: [...s.at], n: s.size > 4 ? 46 : 16, speed: 9 + s.size * 1.4, life: 1.4, fall: 0, size: 0.09, colour: s.side === 'ours' ? [3, 5, 9] : [9, 3.4, 0.8] }); } sparks.burst({ t: BIG, p: blasts.at(-3).p, n: 700, speed: 62, life: 2.6, fall: 0, size: 0.16, spread: 20 }); },
    at(t) { begin(t, 0.85); stream(t, 26, 1.1, 0.4, heroPath(t)); for (const s of all) { const e = doom.get(s) ?? 1e3; fly(s, Math.min(t, e)); if (t > e) { boom(s.at, t - e, s.size > 4 ? s.size * 1.5 : 4.5); if (s.size > 4) { s.burnt = clamp((t - e) * 2); s.power = 0; s.roll += (t - e) * 0.12; } else s.on = false; } }
      for (const x of blasts) boom(x.p, t - x.t, x.size); if (t > BIG) { MUM.burnt = clamp((t - BIG) * 1.5); MUM.power = 0; MUM.roll = (t - BIG) * 0.07; }
      for (const s of shots) { const u = t - s.t; if (u < 0 || u > 0.6 || !s.from.on || s.from.burnt) continue; const p = s.from.at, r = s.to.at.map((x, i) => x + s.miss[i]), c = s.mine ? [1.6, 4.5, 12] : [12, 2.4, 0.6]; if (s.beam && s.from.size > 4) { if (u < 0.35) { const l = Math.hypot(...r.map((x, i) => x - p[i])); bolt(p.map((x, i) => (x + r[i]) / 2), r, l, 1.6 * (1 - u / 0.35) + 0.2, c.map((x) => x * 0.8)); } } else bolt(p.map((x, i) => mix(x, r[i], u / 0.6)), r, 5, 1, c); if (u < 0.07 && list.length < 60) list.push({ p, size: 1.4 + s.from.size * 0.12, k: 1, colour: c.map((x) => x * 0.4) }); }
      const p = hero.at, jolt = t > BIG ? Math.exp(-(t - BIG) * 1.6) : 0, h = hold(t * 1.7, 3 + jolt * 16); return { eye: [p[0] - 12 + h[0], p[1] + 2.6 + h[1], p[2] + 5], look: [p[0] + 18, p[1], p[2] - 3], fov: 46, focus: 900, film: { ...FILM, light: 0.95 + jolt * 0.35, glow: 0.13 }, faces: {} }; } };

  // ---- afterwards: wrecks, and the one who is left. From `wake` on its engine burns again and it turns to them
  const WAKE = 4.4, after = { hits: [{ t: WAKE, kind: 'land', power: 1 }], enter() { sparks.clear(); for (let i = 0; i < 26; i++) sparks.burst({ t: i * 0.45, p: [(rnd() - 0.5) * 60, (rnd() - 0.5) * 26, -10 - rnd() * 40], n: 9, speed: 2.4, life: 1.9, fall: 0, size: 0.07 }); },
    at(t) { begin(t, 0.3); stream(t, 0.6, 0.35, 0.3); let kept = 0; const wake = clamp((t - WAKE) / 0.5), go = Math.max(0, t - WAKE - 1.2);
      for (const s of all) { const d = s.side === 'ours' ? 1 : -1, [u, v, w, k] = s.r; if (s === hero) continue;
        if (s.side === 'theirs' && (s.size > 40 || s.i % 2)) { formed(s, t, -190); s.at[1] *= 1.2; if (list.length < 64 && (s.size > 4 || s.i % 6 === 1)) list.push({ p: s.at, size: 1.6 + s.size * 0.12, k: 0.5 + 0.2 * Math.sin(t * 3 + s.seed), colour: [3, 0.5, 0.3], hard: 1 }); continue; } // what is left of them, far off, a wall of red lights
        if (s.size < 4 && s.i % 9) { s.on = false; continue; } kept++; s.burnt = 1; s.power = 0; const a2 = kept * 2.4, r = 17 + s.size * 1.7 + u * 70; s.at = [Math.cos(a2) * r * 1.25 - 8, (v - 0.5) * 46 - (Math.abs(v - 0.5) < 0.16 ? 9 : 0), -10 - s.size * 1.9 - Math.abs(Math.sin(a2)) * r * 0.8]; s.way = [Math.cos(s.seed), (w - 0.5) * 1.3, Math.sin(s.seed)]; s.roll = s.seed + t * (k - 0.5) * 0.25; }
      hero.at = [go * go * 9, 0, 0]; hero.way = [1, 0.02, 0]; hero.roll = mix(0.7 + t * 0.05, 0, ease((t - WAKE) / 1.4)); hero.power = wake * (1 + 0.9 * Math.exp(-(t - WAKE) * 1.5)) + (t < WAKE && Math.sin(t * 23) * Math.sin(t * 7.1) > 0.72 && t > 2.6 ? 0.25 : 0); if (wake > 0) list.push({ p: [hero.at[0] - 1.5, 0, 0], size: 5 * Math.exp(-(t - WAKE) * 2) + 1, k: 0.7, colour: OURS, hard: 1 });
      const h = hold(t * 0.5, 0.6), k = ease(t / 9); return { eye: [mix(-3, -9, k) + h[0], mix(0.4, 2.2, k) + h[1], mix(9, 7, k)], look: [mix(0, 14, k), 0.2, mix(0, -1, k)], fov: 38, focus: 14, film: { ...FILM, light: 1.5, tint: [0.96, 1, 1.08], pale: 0.35 }, faces: {} }; } };

  // ---- they have won and go: turned away from us, engines lit, row after row jumps, the big ones last, until nobody is there but us (Phex: "you should see the enemy winning fleet jumping away and the counter go fast to 0")
  const GO = [1.5, 4.7], away = () => (away.list ??= (() => { const big = of('theirs').filter((s) => s.size > 40); return [...all.filter((s) => s.side === 'theirs' && s.size < 40).sort((a, b) => rank.get(a) - rank.get(b)).slice(0, 217 - big.length), ...big]; })());
  const leave = { hits: [0, 1, 2].map((i) => ({ t: GO[1] - 0.04 + i * 0.02, kind: 'land', power: 1 })), enter() { after.enter(); }, at(t) {
    const v = after.at(Math.min(4.2, t * 0.5)), L = away(); uTime.value = t; uKey.value.set(1, 0.95, 0.88).multiplyScalar(0.55); list.length = 0; for (const s of all) if (s.side === 'theirs' && (!s.burnt || s.size < 4)) s.on = false;
    list.push({ p: [hero.at[0] - 1.5, hero.at[1], hero.at[2]], size: 0.55, k: 0.5 + 0.2 * Math.sin(t * 2.2), colour: OURS }); hero.burnt = 0; L.forEach((s, i) => { formed(s, t, -24); s.at[0] += t * 3; s.at[1] = s.at[1] * 0.8 + 12; const u = t - mix(GO[0], GO[1], (i + 1) / L.length), k = clamp((u + 0.2) / 0.2); s.on = u < 0; s.burnt = 0; s.way = [1, 0, 0]; s.power = 1.2 + clamp((u + 0.9) / 0.7) * 1.6; s.at[0] += k * k * 330; s.long = 1 + k * (s.size > 40 ? 2 : 14); s.hot = k * (s.size > 4 ? 0.12 : 0.7); if (u > -0.12 && u < 0.4 && list.length < 66) list.push({ p: s.at, size: (1.5 + s.size * 0.9) * Math.exp(-Math.max(0, u) * 4), k: Math.exp(-Math.max(0, u) * 8), colour: [6, 1.8, 0.9], hard: 1 }); });
    const h = hold(t * 0.6, 0.7), k = ease(t / 7); return { ...v, eye: [mix(-12, -15, k) + h[0], mix(1.2, 2.4, k) + h[1], mix(12, 11, k)], look: [30, 6.5, -9], fov: 46, focus: 900, film: { ...v.film, light: 1.25 } }; } };
  const rank = new Map(); for (const side of ['ours', 'theirs']) all.filter((s) => s.side === side).sort((a, b) => a.r[3] * 7 % 1 - b.r[3] * 7 % 1).forEach((s, i) => rank.set(s, i)); // who is gone first when a shot says how many are left
  const own = people ? await createScenes({ stage, scene, root, planet, sky, uKey, uSun, uTime, list, sparks, bolt, stream, boom, begin, FILM, flameGeo, flameMat, people, lights, step }) : { chapters: {}, skies: {}, FACTS: {}, show() {} }, chapters = { fleet, arrive, line, clash, after, leave, ...own.chapters }, skies = { war: sky.material.uniforms.tSky.value, ...own.skies }; let now = null;
  const A = { all, hero, sets: { battle: { chapters } }, clock: null, FACTS: { BIG, WAKE, GO, ...own.FACTS }, hide() { root.visible = sparks.mesh.visible = false; flashes.show([], cam); own.show(null); now = null; },
    view(c, at, faces = {}, change = null) {
      const C = chapters[c.id]; root.visible = sparks.mesh.visible = true; if (now !== C) { C.enter(); now = C; for (const G of groups) G.mesh.visible = G.fire.visible = !C.group; own.show(C.group ?? null); } let v = C.at(at, A.clock ?? at, faces); if (c.id === 'clash' && c.count) for (const s of all) if (s !== hero && s !== MUM && rank.get(s) >= c.count[s.side === 'ours' ? 0 : 1]) s.on = false; if (change) v = { ...v, ...change(v, A) }; if (!C.group) lay(); boltsDone();
      const wide = stage.width / Math.max(1, stage.height), tan = Math.tan(v.fov * Math.PI / 360); cam.near = 0.5; cam.far = 2600; cam.fov = Math.min(84, 2 * Math.atan(tan * Math.max(1, Math.min(2.1, 1.5 / wide))) * 180 / Math.PI); cam.updateProjectionMatrix(); cam.position.set(...v.eye); cam.up.set(Math.sin(v.tilt ?? 0), Math.cos(v.tilt ?? 0), 0); cam.lookAt(look.set(...v.look)); cam.updateMatrixWorld(); three.getDrawingBufferSize(size); SCALE.value = size.y / (2 * Math.tan(cam.fov * Math.PI / 360));
      sky.rotation.y = v.turn ?? 0; sky.material.uniforms.tSky.value = skies[v.sky ?? 'war']; sparks.show(at); flashes.show(list, cam); film.set({ ...v.film, focus: v.focus }); return v;
    } };
  return A;
}
