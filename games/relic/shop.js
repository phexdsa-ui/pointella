// Ivan's shop in 3D (docs/relic.md): the counter, the shelves of junk behind him, the night market behind the customer, the two
// of them, the thing on the counter, and where the camera looks from.
//   const shop = createShop(canvas, { host, pixels, onFrame, onSize })   on the engine's view (src/engine/stage.js): these go to it
//     .engine                the view: start(), draw(), judge(gap), lost
//     .person(id, { step })  builds a character (kept while they are needed); .drop(id)
//     .dealer, .buyer        who stands where now (.set({ dealer, buyer }))
//     .enter(), .leave()     the buyer walks up to the counter, or away; promises
//     .show(key)             puts a good on the counter (null: nothing)
//     .look(shot, cut)       'title' | 'buyer' | 'close' | 'dealer' | 'good'; cut: at once
//     .act(person, move)     a move of the shared moves (src/chars/moves), then back to standing
//     .update(dt, faces)     faces: { dealer, buyer } = what the talker needs (talk.js), with k: how strong a mood shows
//     .coins()               a burst of gold from the counter
//     .draw()
import * as THREE from 'three';
import { createStage } from '../../src/engine/stage.js';
import { createSurroundings } from '../../src/engine/surroundings.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildTextured } from '../../src/chars/cast/build-textured.js';
import { dayLook } from '../../src/chars/cast/rigged.js';
import { createActor, createTrack } from '../../src/chars/moves/play.js';
import { createTalker, talkTurns, HEAD } from '../../src/chars/talk.js';
import { makeGood, dropGood, MODELS } from './goods.js';

const TOP = 4.75, FAR = -17; // the counter's height; where the customers come from
const SPOT = { dealer: [-1.1, 7.2, Math.PI], buyer: [0.2, 0, 0] }, GOOD = [1.15, 3.5];
// where each shot looks at, from how far, turned and tipped, and how much of the picture's width it needs
const SHOTS = {
  title: { at: [-1.1, 7.5, 7.2], yaw: Math.PI + 0.12, pitch: 0.05, h: 7.4, w: 6.2 },
  dealer: { at: [-0.8, 7.9, 6.6], yaw: Math.PI + 0.3, pitch: 0.05, h: 5.6, w: 5 },
  buyer: { at: [0.3, 7.3, 0.6], yaw: 0.16, pitch: 0.07, h: 6.6, w: 5.4 },
  close: { at: [0.2, 8.9, 0.6], yaw: 0.1, pitch: 0.02, h: 3, w: 2.5 },
  good: { at: [GOOD[0], TOP + 1.05, GOOD[1]], yaw: 0.3, pitch: 0.28, h: 3.7, w: 3.4 },
};
const smooth = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
const dotMat = (size) => new THREE.ShaderMaterial({
  uniforms: { uScale: { value: 800 }, uT: { value: 0 }, uSize: { value: size } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `uniform float uScale, uT, uSize; attribute vec3 aCol; attribute float aBig; varying vec3 vCol;
    void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mv; vCol = aCol * (0.82 + 0.18 * sin(uT * 1.7 + position.x * 3.1 + position.y * 5.3)); gl_PointSize = max(1.5, uSize * aBig * uScale / -mv.z); }`,
  fragmentShader: 'varying vec3 vCol; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; vec3 c = vCol * exp(-d * 2.6); gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0)); }',
});
function points(list, size) { // [x, y, z, r, g, b, big]
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((p) => p.slice(0, 3)), 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(list.flatMap((p) => p.slice(3, 6)), 3)); g.setAttribute('aBig', new THREE.Float32BufferAttribute(list.map((p) => p[6] ?? 1), 1));
  const o = new THREE.Points(g, dotMat(size)); o.frustumCulled = false; return o;
}

export function createShop(canvas, { host, pixels, onFrame, onSize } = {}) {
  const engine = createStage({ canvas, host, pixels, onFrame, cam: new THREE.PerspectiveCamera(30, 1, 0.3, 120), options: { alpha: false },
    onSize: () => { S.scale = canvas.height / 2 / Math.tan(cam.fov * Math.PI / 360); scene.traverse((o) => { if (o.isPoints) o.material.uniforms.uScale.value = S.scale; }); onSize?.(); },
    onBack: () => { around.again(); engine.draw(); } }), { three, scene, cam } = engine; // what the relics mirror is drawn anew
  three.setClearColor(0x070a18); scene.fog = new THREE.Fog(0x070a18, 20, 48);
  const around = createSurroundings(engine), room = () => around.get('room', () => new RoomEnvironment(), 0.04);
  scene.add(new THREE.HemisphereLight(0xcfdcff, 0x3a2418, 1.15));
  const sun = new THREE.DirectionalLight(0xffe6c4, 2.1); scene.add(sun, sun.target); // it follows the camera: a face is always lit from the front
  for (const [x, z, c] of [[-9, -6, 0x4fd1ff], [10, 13, 0xff7b54]]) { const l = new THREE.DirectionalLight(c, 1.1); l.position.set(x, 7, z); scene.add(l); }
  const lamp = new THREE.PointLight(0xffb45e, 32, 16, 1.8); lamp.position.set(GOOD[0], TOP + 5, GOOD[1] + 0.6); scene.add(lamp);

  // ---- the shop ----
  const wood = new THREE.MeshStandardMaterial({ color: 0x4b2f20, roughness: 0.65 }), deep = new THREE.MeshStandardMaterial({ color: 0x251a1a, roughness: 0.85 }), cloth = new THREE.MeshStandardMaterial({ color: 0x5a1f3c, roughness: 0.9, side: THREE.DoubleSide });
  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); scene.add(b); return b; };
  box(16, 0.28, 2.9, wood, 0, TOP - 0.14, 3.6); box(15.4, TOP - 0.3, 2.3, deep, 0, (TOP - 0.3) / 2, 3.6);
  const edge = []; for (let x = -7.8; x <= 7.8; x += 0.26) for (const z of [2.12, 5.08]) edge.push([x, TOP - 0.14, z, 0.3, 0.62, 1, 1]);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.25, 0.12, 48), new THREE.MeshStandardMaterial({ color: 0x1b2647, roughness: 0.4, metalness: 0.5 })); plate.position.set(GOOD[0], TOP + 0.06, GOOD[1]); scene.add(plate);
  for (let i = 0; i < 40; i++) { const a = i / 40 * Math.PI * 2; edge.push([GOOD[0] + Math.cos(a) * 1.22, TOP + 0.08, GOOD[1] + Math.sin(a) * 1.22, 1, 0.72, 0.3, 0.8]); }
  // behind Ivan: a wall of shelves, full of the same junk
  const BACK = 12.2; box(26, 17, 0.3, deep, 0, 8, BACK + 1.6);
  for (let k = 0; k < 5; k++) box(24, 0.2, 1.7, wood, 0, 3.1 + k * 2.75, BACK + 0.7);
  for (const x of [-11.6, -5.8, 0.2, 6.2, 11.8]) box(0.24, 16, 1.7, wood, x, 8, BACK + 0.75);
  let r = 11; const rnd = () => { r = (Math.imul(r, 1664525) + 1013904223) >>> 0; return r / 4294967296; };
  const stock = MODELS.map((k) => { const g = makeGood(k); g.traverse((o) => { if (o.material) { o.material.envMap = room(); o.material.envMapIntensity = 0.4; } }); return g; }); let n = 0;
  for (let k = 0; k < 4; k++) for (let x = -10.6; x < 11; x += 1.75 + rnd() * 0.8) { const g = stock[(n++ * 3 + k) % stock.length].clone(); g.position.set(x, 3.2 + k * 2.75, BACK + 0.6 + rnd() * 0.3); g.rotation.y = Math.PI + (rnd() - 0.5) * 1.4; g.scale.setScalar(0.8 + rnd() * 0.18); scene.add(g); }
  for (let k = 0; k < 5; k++) for (let x = -11.4; x <= 11.6; x += 0.42) edge.push([x, 3.1 + k * 2.75, BACK - 0.17, 1, 0.55, 0.22, 0.8]);
  scene.add(points(edge, 0.13));
  // behind the customer: the night market, stalls with striped roofs, lanterns out of focus, a planet
  const lights = [], stripes = [0xa33d2c, 0x2c4c93, 0x7a4b99, 0x2f7a68];
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(90, 40), new THREE.MeshStandardMaterial({ color: 0x161a30, roughness: 0.9 })); ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -16); scene.add(ground);
  for (const [i, [x, z]] of [[-9.5, -12], [9.8, -11], [-16, -19], [16.5, -20], [-8, -26], [8.5, -27]].entries()) {
    const w = 7, m = new THREE.MeshStandardMaterial({ color: stripes[i % 4], roughness: 0.85 }), pale = new THREE.MeshStandardMaterial({ color: 0xcbb99a, roughness: 0.9 });
    for (let s = 0; s < 7; s++) { const p = box(w / 7, 0.12, 3.4, s % 2 ? pale : m, x - w / 2 + (s + 0.5) * w / 7, 8.4, z + 1); p.rotation.x = 0.42; }
    box(w, 3.4, 2, deep, x, 1.7, z + 0.6); for (const s of [-1, 1]) box(0.2, 9, 0.2, wood, x + s * w / 2, 4.5, z + 2);
    for (let k = 0; k < 5; k++) lights.push([x - 2.8 + k * 1.4, 7.1 + 0.3 * Math.cos(k * 1.6), z + 2.6, ...(k % 2 ? [1, 0.62, 0.2] : [1, 0.42, 0.24]).map((v) => v * 0.8), 1 + (k % 3) * 0.25]);
  }
  for (let k = 0; k < 3; k++) for (let i = 0; i <= 16; i++) { const u = i / 16; lights.push([-15 + u * 30, 13.2 - k * 0.7 - Math.sin(u * Math.PI) * 2.6, -8 - k * 6, 1, 0.7 - k * 0.1, 0.32, 0.62]); } // strings of lamps over the lane
  scene.add(points(lights, 0.95));
  const stars = []; for (let i = 0; i < 500; i++) { const a = -Math.PI * rnd(), h = 6 + rnd() * 34; stars.push([Math.cos(a) * 60, h, Math.sin(a) * 60, 0.5 + rnd() * 0.4, 0.6 + rnd() * 0.3, 1, 0.5 + rnd()]); }
  scene.add(points(stars, 0.24));
  { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'), g = x.createRadialGradient(90, 84, 10, 128, 128, 126); g.addColorStop(0, '#8fb6e8'); g.addColorStop(0.45, '#5563b8'); g.addColorStop(0.86, '#231f58'); g.addColorStop(1, 'rgba(12,12,40,0)'); x.fillStyle = g; x.beginPath(); x.arc(128, 128, 126, 0, 7); x.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const p = new THREE.Mesh(new THREE.PlaneGeometry(13, 13), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false, depthWrite: false })); p.position.set(-7.5, 19, -55); scene.add(p); }
  // a hanging cloth frames the stall
  const roof = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 16, 24, 1, true, 0, Math.PI), cloth); roof.rotation.set(0, 0, Math.PI / 2); roof.scale.set(0.9, 1, 1.4); roof.position.set(0, 13.4, 1.5); scene.add(roof);

  // ---- the gold ----
  const GOLD = 70, gp = Array.from({ length: GOLD }, () => ({ p: [0, -9, 0], v: [0, 0, 0] })), gold = points(gp.map(() => [0, -9, 0, 1, 0.75, 0.25, 1]), 0.3); scene.add(gold); let goldT = 9;

  // ---- people ----
  const made = new Map(), S = { engine, three, scene, cam, dealer: null, buyer: null, good: null, gain: 1.7, shot: 'title', t: 0, made, moving: null };
  S.person = async (id, { step } = {}) => {
    if (made.has(id)) return made.get(id);
    const c = await buildTextured(scene, id, { jaw: true, look: dayLook(id), phone: true, step });
    c.id = id; c.actor = createActor(c); c.place = new THREE.Group(); let g = c.mesh; while (g.parent !== scene) g = g.parent; scene.add(c.place); c.place.add(g);
    c.talker = createTalker({ seed: made.size + 2 }); c.track = createTrack(); c.track.play(0, 'calm', { from: made.size * 2.1 }); c.back = null; c.place.visible = c.highlights.visible = false;
    c.highlights.material.uniforms.uScale.value = S.scale ?? 800;
    made.set(id, c); return c;
  };
  S.drop = (id) => {
    const c = made.get(id); if (!c) return; made.delete(id);
    c.place.traverse((o) => { for (const m of [o.material].flat()) if (m) { for (const v of Object.values(m)) if (v?.isTexture) v.dispose(); m.dispose(); } });
    c.dispose(); scene.remove(c.place); c.highlights.material.dispose(); if (S.buyer === c) S.buyer = null;
  };
  const stand = (c, [x, z, turn]) => { c.x = x; c.z = z; c.turn = turn; c.place.visible = c.highlights.visible = true; };
  S.set = ({ dealer, buyer }) => { if (dealer) { S.dealer = dealer; stand(dealer, SPOT.dealer); } if (buyer !== undefined) { if (S.buyer && S.buyer !== buyer) S.buyer.place.visible = S.buyer.highlights.visible = false; S.buyer = buyer; if (buyer) stand(buyer, [SPOT.buyer[0], FAR, 0]); } };
  S.act = (c, move, { secs = 2.4, speed = 1, fade = 0.35 } = {}) => { c.track.play(S.t, move, { fade, speed }); c.back = S.t + secs; };
  const walk = (from, to, turn, secs) => new Promise((done) => { S.moving?.done(); S.moving = { from, to, turn, secs, t: 0, done }; S.buyer.track.play(S.t, 'stroll', { fade: 0.25, speed: 0.95 }); S.buyer.back = null; });
  S.enter = () => walk(FAR, SPOT.buyer[1], [0, 0], 2.3);
  S.leave = () => walk(SPOT.buyer[1], FAR, [0, Math.PI], 2.5);
  S.show = (key) => { if (S.good) dropGood(S.good); S.good = null; if (!key) return; const g = S.good = makeGood(key); g.traverse((o) => { if (o.material) { o.material.envMap = room(); o.material.envMapIntensity = 0.75; } }); g.position.set(GOOD[0], TOP + 0.12, GOOD[1]); g.born = S.t; scene.add(g); };
  S.coins = () => { goldT = 0; for (const o of gp) { const a = Math.random() * 6.28, s = 1 + Math.random() * 2.2; o.p = [GOOD[0], TOP + 0.6, GOOD[1]]; o.v = [Math.cos(a) * s, 6 + Math.random() * 5, Math.sin(a) * s]; } };

  let eye = null;
  S.look = (shot, cut = false) => { S.shot = shot; if (cut) eye = null; };
  function frame(dt) {
    const s = SHOTS[S.shot], half = Math.tan(cam.fov * Math.PI / 360), big = S.shot === 'close' && S.buyer?.R.muzzle ? 1.35 : 1, d = Math.max(s.h / 2 / half, s.w / 2 / half / cam.aspect) * big, at = [...s.at];
    if (S.shot === 'close' && S.buyer?.head) { at[1] = S.buyer.head - 0.15 * s.h * big + 0.45; } // each of them has their face at another height
    const goal = [...at, d, s.yaw + 0.02 * Math.sin(S.t * 0.35), s.pitch];
    eye = eye ? eye.map((x, i) => x + (goal[i] - x) * (1 - Math.exp(-dt * 5))) : goal;
    const [x, y, z, r, a, p] = eye; cam.position.set(x + Math.sin(a) * Math.cos(p) * r, y + Math.sin(p) * r, z + Math.cos(a) * Math.cos(p) * r); cam.lookAt(x, y, z);
    sun.position.set(x + Math.sin(a - 0.5) * 9, y + 5, z + Math.cos(a - 0.5) * 9); sun.target.position.set(x, y, z);
  }
  function pose(c, f, dt) {
    if (c.back && S.t > c.back) { c.track.play(S.t, 'calm', { fade: 0.5 }); c.back = null; }
    if (c.track.segs.length > 3) c.track.segs.splice(0, c.track.segs.length - 3); // only the last moves still show
    const p = c.track.pose(S.t); p.hip[0] = p.hip[2] = 0; // the page moves them, not the clip
    const params = c.talker.update(dt, { tune: c.R.tune, ...f }), k = (f.k ?? 1) * (f.talking ? 1 : S.gain), face = { ...params };
    if (k !== 1) for (const key of Object.keys(face)) if (!HEAD.includes(key) && !['jawOpen', 'eyeClose', 'gazeX', 'gazeY'].includes(key)) face[key] = Math.max(-1, Math.min(1, face[key] * k)); // stronger than while talking; a poker face less
    if (f.no) face.headYaw += Math.sin(S.t * 9) * 0.16 * f.no; if (f.yes) face.headPitch += Math.sin(S.t * 8) * 0.12 * f.yes;
    const turns = { Waist: [[1, 0, 0, c.lean = (c.lean ?? 0) + ((f.lean ?? 0) - (c.lean ?? 0)) * (1 - Math.exp(-dt * 4))]] }; talkTurns(turns, S.t, face, f.talking);
    c.place.position.set(c.x, -c.actor.floor, c.z); c.place.rotation.y = c.turn; c.place.updateMatrixWorld(true);
    c.actor.apply(p, { turns, fist: 0.25 }); c.place.updateMatrixWorld(true); c.update({ dt }); c.face?.set(face); c.shown = face;
    { const y = c.actor.spot('Head').y - c.actor.floor; c.head = c.head == null ? y : c.head + (y - c.head) * (1 - Math.exp(-dt * 0.6)); }
  }
  S.update = (dt, faces = {}) => {
    S.t += dt;
    const m = S.moving; if (m && S.buyer) {
      m.t = Math.min(m.secs, m.t + dt); const leaving = m.turn[1] > 0, u = m.t / m.secs, go = leaving ? Math.max(0, (u - 0.14) / 0.86) : 1 - (1 - u) ** 1.5;
      S.buyer.z = m.from + (m.to - m.from) * go; S.buyer.turn = m.turn[0] + (m.turn[1] - m.turn[0]) * smooth(u / 0.25);
      if (m.t >= m.secs) { S.moving = null; S.buyer.track.play(S.t, 'calm', { fade: 0.35 }); m.done(); }
    }
    for (const k of ['dealer', 'buyer']) { const c = S[k]; if (c?.place.visible) { c.highlights.visible = !(k === 'buyer' && S.shot === 'good'); pose(c, faces[k] ?? {}, dt); } }
    if (S.good) { const a = Math.min(1, (S.t - S.good.born) / 0.4); S.good.rotation.y = 0.35 + Math.sin((S.t - S.good.born) * 0.7) * 0.7; S.good.scale.setScalar(0.2 + 0.8 * (1 - (1 - a) ** 3)); }
    if (goldT < 2) { goldT += dt; const at = gold.geometry.attributes.position; gp.forEach((o, i) => { o.v[1] -= 16 * dt; o.p = o.p.map((x, a) => x + o.v[a] * dt); at.setXYZ(i, ...(goldT < 1.9 ? o.p : [0, -9, 0])); }); at.needsUpdate = true; }
    scene.traverse((o) => { if (o.isPoints && o.material.uniforms?.uT) o.material.uniforms.uT.value = S.t; });
    frame(dt);
  };
  S.draw = engine.draw;
  return S;
}
