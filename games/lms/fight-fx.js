// Last Man Standing: what flies about a ship in the 3D fight (docs/lms/battles.md, "Effects"; Phex, 2026-12-25: "add more effects
// (movement engines, thrusters, ...)"): engine flames, side thrusters, streaks, smoke and wrecks. Each kind is one draw for all of
// them. Flames are set anew every frame; streaks, smoke and wrecks are written once and the graphics card moves and fades them.
//
//   const fx = createFightFx({ scene, time, scale, room })    room: how many of each at once (ROOM); time, scale: { value } the clock and px a unit at distance 1 (fight-3d.js)
//   fx.begin()                          before the ships of a frame: no flames yet
//   fx.flame(at, dir, len, w, c, k)     a flame from `at` along `dir` (one long), k its brightness
//   fx.streak(a, b, c, w, life)         a piece of a light trail from a to b
//   fx.smoke(p, v, size, life, warm)    a puff; warm 0..1: still lit by the fire in it
//   fx.wreck(p, v, size, life)          a tumbling piece of hull with glowing edges
//   fx.send()                           after them: only what is new goes to the card
//   fx.clear()                          another fight
//   fx.n                                { flames, streaks, smoke, wrecks } made; flames: in this frame
//   nozzles(geo)                        where a model's engines are (lightGeometry: nose +z, one long): [{ x, y, z }] one or two
import * as THREE from 'three';

export const ROOM = Object.freeze({ flames: 12000, streaks: 6000, smoke: 500, wrecks: 160 });

// The light models do not say where their engines are, so it is read off the tail: nothing near the middle there: two, left and right
export function nozzles(geo) {
  const p = geo.attributes.position, tail = []; let low = 1;
  for (let i = 0; i < p.count; i++) low = Math.min(low, p.getZ(i));
  let y = 0; for (let i = 0; i < p.count; i++) if (p.getZ(i) < low + 0.1) { tail.push(Math.abs(p.getX(i))); y += p.getY(i); }
  tail.sort((a, b) => a - b); y /= tail.length; const at = (q) => tail[Math.floor(q * (tail.length - 1))], z = low + 0.03;
  return at(0.1) > 0.055 ? [{ x: at(0.5), y, z }, { x: -at(0.5), y, z }] : [{ x: 0, y, z }];
}

export const NOISE = `float h1(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n1(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.0), f.x), f.y); }`;

// Where the next one of a list goes that is written round and round: the first of the next few places whose own is over. None: -1, and
// the new one is left out. Taking the place of one that still shines puts it out in the middle of its life, and in a big battle that
// made everything flicker (Phex, 2026-12-28: "something is flickering especially at battle start"). aT: born, life, ... of each
const LOOK = 24;
export function freePlace(aT, size, head, room, now) {
  for (let k = 0; k < LOOK; k++) { const i = (head + k) % room, life = aT[i * size + 1]; if (!(life > 0) || now < aT[i * size] || now - aT[i * size] >= life * 0.9) return k; }
  return -1;
}

// A list on the card: attrs { name: numbers each }, written round and round; next(): where the next one goes, -1: no room (only with a
// `time`, and `aT` as above), send(): only what is new
export function cardList(scene, base, attrs, room, material, order, time = null) {
  const geo = new THREE.InstancedBufferGeometry(); geo.index = base.index; for (const [k, a] of Object.entries(base.attributes)) geo.setAttribute(k, a);
  for (const [k, size] of Object.entries(attrs)) geo.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(room * size), size).setUsage(THREE.DynamicDrawUsage));
  geo.instanceCount = 0;
  const mesh = new THREE.Mesh(geo, material); mesh.frustumCulled = false; mesh.renderOrder = order; scene.add(mesh);
  const A = Object.fromEntries(Object.keys(attrs).map((k) => [k, geo.attributes[k]])); let head = 0, fresh = 0;
  return { A, mesh, room,
    next() { const k = time ? freePlace(A.aT.array, 4, head, room, time.value) : 0; if (k < 0) return -1; fresh += k; const i = (head + k) % room; head = (i + 1) % room; fresh++; geo.instanceCount = Math.min(room, Math.max(geo.instanceCount, i + 1)); return i; },
    restart() { head = fresh = 0; geo.instanceCount = 0; if (time) A.aT.array.fill(0); },
    send() {
      if (!fresh) return; const m = Math.min(fresh, room), from = (head - m + room) % room;
      for (const [k, a] of Object.entries(A)) { const s = attrs[k]; a.clearUpdateRanges(); a.addUpdateRange(from * s, Math.min(m, room - from) * s); if (from + m > room) a.addUpdateRange(0, (from + m - room) * s); a.needsUpdate = true; }
      fresh = 0;
    } };
}

export function createFightFx({ scene, time, scale, room = ROOM }) {
  const n = { flames: 0, streaks: 0, smoke: 0, wrecks: 0 }, rnd = (a = 1) => (Math.random() * 2 - 1) * a;
  const list = (base, attrs, most, material, order) => cardList(scene, base, attrs, most, material, order, attrs.aT ? time : null);
  const light = (vertexShader, fragmentShader) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { uT: time, uScale: scale }, vertexShader, fragmentShader });

  // a flame: a strip along it that turns to the eye, and a disc at the nozzle, so it is there from behind too
  const two = new THREE.BufferGeometry();   // x across -1..1, y along 0..1 (the disc: -1..1), z: 1 the disc
  two.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0, -1, -1, 1, 1, -1, 1, -1, 1, 1, 1, 1, 1]), 3)); two.setIndex([0, 1, 2, 2, 1, 3, 4, 5, 6, 6, 5, 7]);
  const flames = list(two, { aAt: 3, aDir: 3, aC: 4 }, room.flames, light(`attribute vec3 aAt, aDir; attribute vec4 aC; varying vec3 q; varying vec4 c; varying float s;   // aDir: along it, as long as it is; aC.a: its width
      void main() { q = position; c = aC; s = fract(float(gl_InstanceID) * 0.618); vec4 a = viewMatrix * vec4(aAt, 1.0); vec3 d = mat3(viewMatrix) * aDir;
        vec2 side = normalize(vec2(-d.y, d.x) + vec2(1e-5, 0.0)); float seen = length(d.xy) / max(length(d), 1e-4);
        if (position.z < 0.5) { a.xyz += d * position.y; a.xy += side * position.x * aC.a * (0.4 + 0.6 * seen); } else { a.xy += position.xy * aC.a * 1.5; c.rgb *= 0.55; }
        gl_Position = projectionMatrix * a; }`,
    `varying vec3 q; varying vec4 c; varying float s; uniform float uT; ${NOISE}
      void main() { if (q.z > 0.5) { float d = dot(q.xy, q.xy); if (d > 1.0) discard; gl_FragColor = vec4(c.rgb * exp(-d * 5.0) * (1.0 - d), 1.0); return; }
        float y = q.y, w = (1.0 - y) * (0.55 + 0.45 * n1(vec2(q.x * 1.5 + s * 40.0, y * 5.0 - uT * 26.0))) + 0.02, x = abs(q.x) / w; if (x > 1.0) discard;
        float core = exp(-x * x * 7.0) * (1.0 - smoothstep(0.0, 0.62, y)), body = (1.0 - x * x) * (1.0 - y) * (1.0 - y);
        core *= 0.8 + 0.35 * sin(y * 34.0);   // the bright beads of a hard jet
        gl_FragColor = vec4(c.rgb * body * 1.1 + mix(c.rgb, vec3(max(c.r, max(c.g, c.b))), 0.8) * core * 1.5, 1.0); }`), 4);

  // a streak's piece: a strip from a to b that turns to the eye, thinner and darker with its age
  const strip = new THREE.BufferGeometry(); strip.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 1, 0, 0, -1, 1, 0, 1, 1, 0]), 3)); strip.setIndex([0, 1, 2, 2, 1, 3]);
  const streaks = list(strip, { aA: 3, aB: 3, aC: 3, aT: 4 }, room.streaks, light(`uniform float uT, uScale; attribute vec3 aA, aB, aC; attribute vec4 aT; varying vec2 q; varying vec3 c;   // aT: born, how long it lasts, width, age at its old end
      void main() { q = position.xy; float k = (uT - aT.x + (1.0 - position.y) * aT.w) / max(aT.y, 0.001); vec4 a = viewMatrix * vec4(aA, 1.0), b = viewMatrix * vec4(aB, 1.0), m = mix(a, b, position.y);
        vec2 d = b.xy - a.xy; vec2 side = normalize(vec2(-d.y, d.x) + vec2(1e-6, 0.0)); float left = max(0.0, 1.0 - k), w = max(aT.z * (0.25 + 0.75 * left), 0.9 * -m.z / uScale);
        m.xy += side * position.x * w; c = aC * left * left; gl_Position = aT.y <= 0.0 || uT - aT.x > aT.y ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * m; }`,
    'varying vec2 q; varying vec3 c; void main() { float x = 1.0 - q.x * q.x; gl_FragColor = vec4(c * x * x, 1.0); }'), 2);

  // smoke: dark, so it covers what is behind it instead of adding to it
  const card = new THREE.BufferGeometry(); card.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3)); card.setIndex([0, 1, 2, 2, 1, 3]);
  const smoke = list(card, { aP: 3, aV: 3, aT: 4 }, room.smoke, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: time },
    vertexShader: `uniform float uT; attribute vec3 aP, aV; attribute vec4 aT; varying vec2 q; varying vec3 s;   // aT: born, life, size, warm
      void main() { float age = uT - aT.x, k = age / max(aT.y, 0.001), r = float(gl_InstanceID) * 2.4 + age * 0.35; q = position.xy; s = vec3(k, aT.w, r);
        vec4 m = viewMatrix * vec4(aP + aV * (1.0 - exp(-1.2 * age)) / 1.2, 1.0); m.xy += mat2(cos(r), sin(r), -sin(r), cos(r)) * position.xy * aT.z * (0.4 + 1.6 * sqrt(max(k, 0.0)));
        gl_Position = k >= 1.0 || age < 0.0 || aT.y <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * m; }`,
    fragmentShader: `varying vec2 q; varying vec3 s; ${NOISE}
      void main() { float d = dot(q, q); if (d > 1.0) discard; float w = n1(q * 2.3 + s.z * 7.0) * 0.65 + n1(q * 5.1 - s.z * 3.0) * 0.35, a = (1.0 - d) * smoothstep(0.18, 0.75, w + 0.3 * (1.0 - d)) * (1.0 - s.x) * min(1.0, s.x * 12.0) * 0.6;
        float hot = s.y * max(0.0, 1.0 - s.x * 3.0) * w; gl_FragColor = vec4(mix(vec3(0.045, 0.05, 0.07), vec3(0.11, 0.115, 0.14), w) + vec3(1.0, 0.36, 0.09) * hot * 1.4, a); }` }), 1);

  // wrecks: broken plates, each pulled a little out of shape, their edges glowing until they have cooled
  const plate = new THREE.IcosahedronGeometry(0.5, 0); { const p = plate.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (p.getZ(i) > 0.2 ? 1.5 : 0.8), p.getY(i) * 0.32, p.getZ(i) * (p.getX(i) > 0 ? 1.3 : 0.7)); plate.computeVertexNormals(); }
  const wrecks = list(plate, { aP: 3, aV: 3, aT: 4 }, room.wrecks, new THREE.ShaderMaterial({ uniforms: { uT: time },
    vertexShader: `uniform float uT; attribute vec3 aP, aV; attribute vec4 aT; varying vec3 vN, vP; varying float vK;   // aT: born, life, size, its own number
      mat3 turn(vec3 u, float a) { float c = cos(a), s = sin(a), k = 1.0 - c; return mat3(c + u.x * u.x * k, u.y * u.x * k + u.z * s, u.z * u.x * k - u.y * s, u.x * u.y * k - u.z * s, c + u.y * u.y * k, u.z * u.y * k + u.x * s, u.x * u.z * k + u.y * s, u.y * u.z * k - u.x * s, c + u.z * u.z * k); }
      void main() { float age = uT - aT.x, k = age / max(aT.y, 0.001); mat3 R = turn(normalize(vec3(sin(aT.w * 9.0), cos(aT.w * 5.0), sin(aT.w * 3.0) + 0.1)), age * (1.0 + 3.0 * fract(aT.w)) + aT.w * 6.0);
        vN = R * normal; vP = position; vK = k; vec3 p = aP + aV * (1.0 - exp(-0.7 * age)) / 0.7 + R * position * aT.z * (1.0 - smoothstep(0.75, 1.0, k));
        gl_Position = k >= 1.0 || age < 0.0 || aT.y <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec3 vN, vP; varying float vK;
      void main() { vec3 n = normalize(vN); float l = 0.18 + 0.75 * max(0.0, dot(n, normalize(vec3(0.5, 0.6, 0.4)))) + 0.2 * max(0.0, -n.y), hot = pow(max(0.0, 1.0 - vK * 1.8), 2.0) * smoothstep(0.42, 0.78, length(vP));
        gl_FragColor = vec4(vec3(0.27, 0.29, 0.34) * l + vec3(1.0, 0.42, 0.1) * hot * 1.6, 1.0); }` }), 0);

  const three = (a, i, v) => { a.array[i * 3] = v.x; a.array[i * 3 + 1] = v.y; a.array[i * 3 + 2] = v.z; };
  const four = (a, i, x, y, z, w) => { const o = i * 4, t = a.array; t[o] = x; t[o + 1] = y; t[o + 2] = z; t[o + 3] = w; };
  return {
    n, nozzles,
    begin() { flames.restart(); n.flames = 0; },
    flame(at, dir, len, w, c, k = 1) {
      if (n.flames >= room.flames) return; n.flames++; const i = flames.next(), d = flames.A.aDir.array;
      three(flames.A.aAt, i, at); d[i * 3] = dir.x * len; d[i * 3 + 1] = dir.y * len; d[i * 3 + 2] = dir.z * len; four(flames.A.aC, i, c.r * k, c.g * k, c.b * k, w);
    },
    streak(a, b, c, w, life, gap = 0) { const i = streaks.next(); if (i < 0) return; n.streaks++; const q = streaks.A.aC.array; three(streaks.A.aA, i, a); three(streaks.A.aB, i, b); q[i * 3] = c.r; q[i * 3 + 1] = c.g; q[i * 3 + 2] = c.b; four(streaks.A.aT, i, time.value, life, w, gap); },
    smoke(p, v, size, life, warm = 0) { const i = smoke.next(); if (i < 0) return; n.smoke++; three(smoke.A.aP, i, p); three(smoke.A.aV, i, v); four(smoke.A.aT, i, time.value, life, size, warm); },
    wreck(p, v, size, life) { const i = wrecks.next(); if (i < 0) return; n.wrecks++; three(wrecks.A.aP, i, p); three(wrecks.A.aV, i, v); four(wrecks.A.aT, i, time.value, life, size, rnd(50)); },
    send() { for (const q of [flames, streaks, smoke, wrecks]) q.send(); },
    clear() { for (const q of [flames, streaks, smoke, wrecks]) q.restart(); Object.assign(n, { flames: 0, streaks: 0, smoke: 0, wrecks: 0 }); },
  };
}
