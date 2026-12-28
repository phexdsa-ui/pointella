// The live shot (docs/story-scene.md, "A shot like the film's"): Grimm close up with Echo and Viktor behind him in a station's
// corridor, the picture of the storyboard made in Blender, drawn live. Phex, 2026-12-28: "i dont want the whole story yet. but how close
// can we get with rendering scenes like this in real?"
//   const shot = await createPirates(stage, { step })
//     .update(dt, params, talking)   one frame on: breathing, eyes, lamps, dust, the camera; params: Grimm's face (src/chars/talk.js)
//     .place(w, h)                   the camera for a picture this wide and high (an upright phone sees him closer)
//     .turn = [x, y]                 -1..1: looked at a little from the side, from below or above (a finger)
//     .film                          the film look (src/engine/film.js)
//     .again()                       after lost graphics memory
// Sizes are the characters' own (about ten units a person). Nothing is made ready in a tool but the models: the corridor is boxes, its light
// worked out in one shader from the lamps, so ten lamps cost what one does.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildTextured } from '../chars/cast/build-textured.js';
import { createActor, poseAt } from '../chars/moves/play.js';
import { createSurroundings } from '../engine/surroundings.js';
import { createFilm } from '../engine/film.js';

const RED = [1, 0.075, 0.03], AMBER = [1, 0.4, 0.1];
// the lamps, where the storyboard's picture has them: x, y from the picture's middle (in its height), how far off, colour, how fast it stirs
const LAMPS = [[-0.737, 0.13, RED], [-0.489, 0.233, AMBER], [-0.234, 0.341, RED], [0.298, 0.241, RED], [0.576, 0.354, AMBER], [0.857, 0.136, RED]];
const FOV = 24, FAR = 38, WALL = 33, DROP = 0.66; // the camera's angle; how far off the lamps are from it; where the corridor's end is, behind Grimm; how far under his nose it looks

export async function createPirates(stage, { step = async () => {} } = {}) {
  const { scene, cam, three } = stage, around = createSurroundings(stage);
  scene.background = new THREE.Color(0.012, 0.004, 0.002);
  cam.near = 1; cam.far = 90;

  // ---- the three: Grimm whole, with his face; the two behind him as small models, they are out of focus
  const parts = [['grimm', { jaw: true }], ['echo', { small: true }], ['viktor', { small: true }]], cast = {};
  for (const [i, [id, how]] of parts.entries()) {
    const home = new THREE.Group(), c = await buildTextured(home, id, { ...how, step: (at, text) => step((i + at) / parts.length * 0.95, text) });
    c.highlights.removeFromParent(); c.actor = createActor(c); c.home = home; cast[id] = c; scene.add(home);
  }
  const { grimm, echo, viktor } = cast, nose = grimm.nose;
  const behind = (c, x, y, z, k, yaw) => { c.home.scale.setScalar(k); c.home.rotation.y = yaw; const n = new THREE.Vector3(...c.nose).multiplyScalar(k).applyAxisAngle(new THREE.Vector3(0, 1, 0), yaw); c.home.position.set(nose[0] + x - n.x, nose[1] + y - n.y, nose[2] + z - n.z); };

  // ---- light: warm from the front right, red from the left, a little blue in the shadows, orange from behind
  const sun = (colour, strong, x, y, z) => { const l = new THREE.DirectionalLight(colour, strong); l.position.set(nose[0] + x, nose[1] + y, nose[2] + z); l.target.position.set(...nose); scene.add(l, l.target); return l; };
  const key = sun(0xffcb9a, 4.6, 4, 4.5, 8), red = sun(0xff3a1c, 4.4, -8, 1.5, 3.5), blue = sun(0x4a5cff, 0.8, -4, -5, 5), back = sun(0xff7a2a, 3, 2, 6, -7);
  scene.add(new THREE.HemisphereLight(0x6b3a20, 0x140a18, 0.5));
  key.castShadow = true; three.shadowMap.enabled = true; three.shadowMap.type = THREE.PCFSoftShadowMap;
  Object.assign(key.shadow.camera, { left: -3.6, right: 3.6, top: 2.2, bottom: -4.2, near: 2, far: 18 }); key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.02; key.shadow.radius = 3;
  scene.fog = new THREE.FogExp2(new THREE.Color(0.07, 0.02, 0.005), 0.012);
  const room = () => { const s = new THREE.Scene(), box = (c, k, x, y, z, w, h, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); s.add(m); };
    s.background = new THREE.Color(0.035, 0.014, 0.008); box([1, 0.6, 0.32], 9, 7, 6, 6, 3, 4, 0.1); box([1, 0.08, 0.03], 9, -9, 1, 3, 0.1, 5, 3); box([1, 0.35, 0.1], 5, 0, 9, -5, 12, 0.1, 3); box([0.12, 0.14, 0.7], 0.8, -3, -8, 5, 6, 0.1, 5);
    s.dispose = () => s.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); }); return s; };
  scene.environment = around.get('corridor', room, 0.03); scene.environmentIntensity = 0.7;
  for (const c of Object.values(cast)) c.home.traverse((o) => { if (!o.isMesh || !o.visible) return; o.receiveShadow = c === grimm; o.castShadow = c === grimm; o.material.envMapIntensity = 1; o.material.side = THREE.FrontSide; o.material.emissiveIntensity = c === grimm ? 18 : 0; }); // his eyes glow; the small models have no picture of theirs

  // ---- the corridor: its end wall in deep and shallow plates, a sloping ceiling, lamps; and the haze in it
  const lamps = LAMPS.map(([x, y, colour]) => ({ colour, at: new THREE.Vector3(x, y, 0) })), uLamp = { value: lamps.map(() => new THREE.Vector3()) }, uGlow = { value: lamps.map(() => new THREE.Vector3()) }, uTime = { value: 0 };
  const boxes = [], put = (w, h, d, x, y, z, tone, tilt = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.rotateZ(tilt); g.translate(x, y, z); g.setAttribute('aTone', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(tone), 1)); boxes.push(g); };
  let seed = 7; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let x = -24, i = 0; x < 24; i++) { const wide = 1.4 + rnd() * 2.2, deep = i % 2 ? 2.2 + rnd() * 1.2 : 0.4 + rnd() * 0.6; put(wide, 34, deep, x + wide / 2, 0, -WALL + deep / 2, i % 2 ? 0.8 + rnd() * 1.4 : 0.2 + rnd() * 0.35); x += wide + 0.12; }
  put(60, 3, 26, 0, 9.4, -WALL + 12, 0.8, 0.09); for (const x of [-15, -5, 5, 15]) put(1.6, 1.4, 26, x, 8 + x * 0.09, -WALL + 12, 1.2, 0.09);
  const walls = new THREE.Mesh(mergeGeometries(boxes), new THREE.ShaderMaterial({
    uniforms: { uLamp, uGlow, uTime }, vertexShader: 'attribute float aTone; varying float vTone; varying vec3 vAt, vWay; void main() { vTone = aTone; vWay = normal; vec4 p = modelMatrix * vec4(position, 1.0); vAt = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }',
    fragmentShader: `uniform vec3 uLamp[${lamps.length}], uGlow[${lamps.length}]; varying float vTone; varying vec3 vAt, vWay;
      float grain(float x) { return fract(sin(floor(x)) * 43758.5453); }
      void main() { vec3 n = normalize(vWay), eye = normalize(cameraPosition - vAt), c = vec3(0.020, 0.0078, 0.0024) * vTone * (0.75 + 0.35 * n.z) * smoothstep(-9.0, 5.0, vAt.y);
        c += vec3(0.125, 0.049, 0.0125) * vTone * exp(-dot(vAt.xy - vec2(1.0, 6.0), vAt.xy - vec2(1.0, 6.0)) / 60.0) * (0.35 + 0.65 * max(n.z, 0.0)) ; // the warm light that falls in from above
        for (int i = 0; i < ${lamps.length}; i++) { vec3 to = uLamp[i] - vAt; float d = dot(to, to); vec3 l = to / sqrt(d), h = normalize(l + eye);
          c += uGlow[i] * vTone * (0.25 * (0.3 + 0.7 * max(dot(n, l), 0.0)) + 0.5 * pow(max(dot(n, h), 0.0), 30.0)) / (0.6 + d); }
        c *= mix(0.25, 1.0, smoothstep(-15.0, -4.0, vAt.x)); // the dark end of the corridor
        float far = length(cameraPosition - vAt); gl_FragColor = vec4(mix(vec3(0.026, 0.0078, 0.0016), c, exp(-far * 0.012)), 1.0); }` }));
  walls.position.set(nose[0], nose[1], nose[2]); walls.frustumCulled = false; scene.add(walls);
  const shape = new THREE.Shape(), [lw, lh, lr] = [0.46, 0.26, 0.13]; shape.moveTo(-lw + lr, -lh); shape.lineTo(lw - lr, -lh); shape.quadraticCurveTo(lw, -lh, lw, -lh + lr); shape.lineTo(lw, lh - lr); shape.quadraticCurveTo(lw, lh, lw - lr, lh); shape.lineTo(-lw + lr, lh); shape.quadraticCurveTo(-lw, lh, -lw, lh - lr); shape.lineTo(-lw, -lh + lr); shape.quadraticCurveTo(-lw, -lh, -lw + lr, -lh);
  const lit = new THREE.InstancedMesh(new THREE.ShapeGeometry(shape, 4), new THREE.MeshBasicMaterial({ fog: false }), lamps.length); lit.frustumCulled = false; scene.add(lit);
  lamps.forEach((_, i) => lit.setColorAt(i, new THREE.Color(1, 1, 1)));

  // haze that drifts behind him, and dust in the light
  const haze = new THREE.Mesh(new THREE.PlaneGeometry(40, 22), new THREE.ShaderMaterial({ uniforms: { uTime }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float uTime; varying vec2 vUv; float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main() { vec2 p = vUv * vec2(7.0, 4.0) + vec2(uTime * 0.06, -uTime * 0.02); float f = n(p) * 0.5 + n(p * 2.1 + 3.0) * 0.3 + n(p * 4.3 - uTime * 0.05) * 0.2;
        vec2 q = vUv - vec2(0.56, 0.78); gl_FragColor = vec4(vec3(0.11, 0.041, 0.009) * f * exp(-dot(q, q) * 7.0), 1.0); }` }));
  haze.position.set(nose[0], nose[1], nose[2] - 8); scene.add(haze);
  const N = 90, spots = new Float32Array(N * 4); for (let i = 0; i < N; i++) spots.set([(rnd() - 0.5) * 11, (rnd() - 0.5) * 7, -9 + rnd() * 12, rnd()], i * 4);
  const dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3)); dg.setAttribute('aSpot', new THREE.BufferAttribute(spots, 4)); const uDot = { value: 1 };
  const dust = new THREE.Points(dg, new THREE.ShaderMaterial({ uniforms: { uTime, uDot }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uTime, uDot; attribute vec4 aSpot; varying float vK; void main() { float t = uTime * (0.05 + aSpot.w * 0.06); vec3 p = aSpot.xyz; p.y = mod(p.y + 3.5 + t * 1.7, 7.0) - 3.5; p.x += sin(t * 3.0 + aSpot.w * 40.0) * 0.5;
      vec4 v = modelViewMatrix * vec4(p, 1.0); float off = abs(-v.z - 10.0); gl_Position = projectionMatrix * v; float r = 0.022 + off * 0.007; gl_PointSize = max(1.5, r * uDot / -v.z); vK = (0.5 + 0.5 * sin(uTime * 0.7 + aSpot.w * 60.0)) * 0.012 / (r * 6.0) * smoothstep(3.5, 2.6, abs(p.y)); }`,
    fragmentShader: 'varying float vK; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.42, 0.14) * smoothstep(1.0, 0.5, d) * vK * 4.0, 1.0); }' }));
  dust.position.set(...nose); dust.frustumCulled = false; scene.add(dust);

  const film = createFilm(stage, { focus: 12.5, reach: 16, blur: 0.0065, glow: 0.07, from: 0.9, light: 0.8, tint: [1.06, 0.97, 0.78], pale: 0.18, dark: 0.45, grain: 0.03, shade: [0.004, 0.0012, 0.0006] });
  let t = 0, dist = 10, wide = 16 / 9, up = 0; // up: how upright the picture is, 0 to 1
  const m4 = new THREE.Matrix4(), look = new THREE.Vector3(), held = [0, 0];
  const shot = {
    cast, film, turn: [0, 0], nose, still: false, get time() { return t; },
    place(w, h) {
      wide = w / h; cam.aspect = wide; cam.fov = wide >= 1.2 ? FOV : Math.min(34, FOV * (1 + (1.2 - wide) * 0.5)); // upright: a little more angle, his shoulders may go out of the picture
      up = Math.max(0, Math.min(1, (1.2 - wide) * 1.5)); // then the eye goes back and the two step closer together, so that they look over his shoulders
      cam.updateProjectionMatrix(); uDot.value = 2 * three.getDrawingBufferSize(new THREE.Vector2()).y / (2 * Math.tan(cam.fov * Math.PI / 360));
      const k = Math.min(1, wide / 1.45); // the two behind him move in, so an upright picture has them too
      behind(echo, -4.45 * k - up * 0.95, -0.92 + up * 0.75, -12 + up * 3, 1, 0.2); behind(viktor, 5.75 * k + up * 0.75, -0.92 + up * 0.75, -12 + up * 3, 1.02, -0.24);
      lamps.forEach((l, i) => { const H = 2 * Math.tan(FOV * Math.PI / 360) * FAR; l.world = new THREE.Vector3(nose[0] + LAMPS[i][0] * H * Math.max(k, 0.6), nose[1] - DROP + LAMPS[i][1] * H, nose[2] + 10 - FAR); lit.setMatrixAt(i, m4.makeTranslation(l.world.x, l.world.y, l.world.z)); uLamp.value[i].copy(l.world).add(look.set(0, 0, 0.6)); });
      lit.instanceMatrix.needsUpdate = true;
    },
    update(dt, params = null, talking = false) {
      if (!shot.still) t += dt; uTime.value = t;
      // the bodies: the shared idle, slower and heavier for him, the two behind out of step
      const idle = (c, at, turns, o) => { const p = poseAt('idle', at); p.hip[0] = p.hip[2] = 0; c.actor.apply(p, { turns, fist: 0.35, ...o }); };
      const p = params ?? {}, nod = talking ? p.jawOpen * 0.03 : 0;
      idle(grimm, t * 0.62, { NeckTwist01: [[1, 0, 0, -0.08]], Head: [[1, 0, 0, 0.03 + nod + (p.headPitch ?? 0)], [0, 1, 0, -0.16 + (p.headYaw ?? 0)], [0, 0, 1, -0.03 + (p.headRoll ?? 0)]] });
      idle(echo, t * 0.8 + 1.1, { Head: [[0, 1, 0, 0.1 * Math.sin(t * 0.37)], [1, 0, 0, -0.1]] }); idle(viktor, t * 0.7 + 0.4, { Head: [[0, 1, 0, 0.12 * Math.sin(t * 0.29 + 2)], [1, 0, 0, -0.12]] });
      if (params) grimm.face.set(params);
      // the lamps breathe; one of them is loose
      lamps.forEach((l, i) => { const loose = i === 3 && Math.sin(t * 1.3) + Math.sin(t * 2.9) > 1.35 ? 0.35 + 0.3 * Math.sin(t * 41) : 1, k = (0.92 + 0.08 * Math.sin(t * 1.7 + i * 2)) * loose; l.k = k;
        lit.setColorAt(i, new THREE.Color(...l.colour).multiplyScalar(16 * k).addScalar(2.2 * k)); uGlow.value[i].set(...l.colour).multiplyScalar(4.5 * k); });
      lit.instanceColor.needsUpdate = true;
      red.intensity = 4.4 * (0.8 + 0.2 * Math.sin(t * 1.1)); // the alarm's light on him swells and falls
      // the camera: held by hand, a slow way in and out again; a finger leans it to the side
      held[0] += (shot.turn[0] - held[0]) * Math.min(1, dt * 5); held[1] += (shot.turn[1] - held[1]) * Math.min(1, dt * 5);
      const a = held[0] * 0.26 + 0.012 * Math.sin(t * 0.43), b = held[1] * 0.16 + 0.006 * Math.sin(t * 0.61 + 1); dist = 9.4 + up * 4.6 - 0.4 * (0.5 - 0.5 * Math.cos(t * 0.21));
      look.set(nose[0] + 0.12, nose[1] - DROP + 0.012 * Math.sin(t * 1.1), nose[2]); cam.position.set(look.x - 0.55 * (1 - up) + Math.sin(a) * dist, look.y + Math.sin(b) * dist, look.z + Math.cos(a) * Math.cos(b) * dist);
      look.x = cam.position.x - Math.sin(a) * dist; cam.lookAt(look); film.set({ focus: dist + 2.6 });
    },
    again() { around.again(); },
  };
  await step(1, 'Lights'); return shot;
}
