// What the intro's sets share (docs/intro.md): easing, one set of lights for all of them, dust, sparks and flashes, pictures baked once.
// Everything here follows from the time alone, so any moment can be shown again and a film can be recorded frame by frame.
//   ease(x), span(t, a, b), mix(a, b, k), mix3, noise1(t, seed)
//   createLights(scene)           .set({ key: [colour, strength, x, y, z], red, blue, back, sky: [above, below, strength], at }) : the number of
//                                 lights never changes, so nothing has to be made ready again at a cut
//   createSparks(scene, count)    .burst({ t, p, n, speed, up, life, colour, size, fall }) before it starts; .show(t); .clear()
//   createFlashes(scene, count)   .show([{ p, size, k, colour, hard, fire }], cam): soft discs of light; hard: with a bright middle; fire (its age in s): a burst
//   bake(three, w, h, body)       a picture drawn once by a shader over the whole sphere (body: vec4 paint(vec3 way)); .again() after lost memory
import * as THREE from 'three';

export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
export const span = (t, a, b) => ease((t - a) / (b - a));
export const mix = (a, b, k) => a + (b - a) * k;
export const mix3 = (a, b, k) => a.map((x, i) => mix(x, b[i], k));
export const seeded = (seed) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
export const hold = (t, k = 1) => [(Math.sin(t * 0.83) + Math.sin(t * 1.71 + 1)) * 0.05 * k, (Math.sin(t * 0.97 + 2) + Math.sin(t * 2.03)) * 0.04 * k]; // a camera held by hand

export const FBM = `float h(vec3 p) { p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(h(i), h(i + vec3(1,0,0)), f.x), mix(h(i + vec3(0,1,0)), h(i + vec3(1,1,0)), f.x), f.y), mix(mix(h(i + vec3(0,0,1)), h(i + vec3(1,0,1)), f.x), mix(h(i + vec3(0,1,1)), h(i + vec3(1,1,1)), f.x), f.y), f.z); }
  float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 6; i++) { s += a * n3(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= 0.5; } return s; }`;

export function createLights(scene) {
  const L = Object.fromEntries(['key', 'red', 'blue', 'back'].map((n) => { const l = new THREE.DirectionalLight(0xffffff, 1); scene.add(l, l.target); return [n, l]; })), sky = new THREE.HemisphereLight(0xffffff, 0, 1); scene.add(sky);
  const { key } = L; key.castShadow = true; Object.assign(key.shadow.camera, { left: -4, right: 4, top: 3, bottom: -5, near: 1, far: 20 }); key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0008; key.shadow.normalBias = 0.02; key.shadow.radius = 3;
  return { ...L, sky, set({ at = [0, 0, 0], sky: s, ...more }) {
    for (const [n, [c, k, x, y, z]] of Object.entries(more)) { const l = L[n]; l.color.set(c); l.intensity = k; l.position.set(at[0] + x, at[1] + y, at[2] + z); l.target.position.set(...at); l.target.updateMatrixWorld(); }
    if (s) { sky.color.set(s[0]); sky.groundColor.set(s[1]); sky.intensity = s[2]; }
  } };
}

const DOT = 'varying vec3 vCol; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; gl_FragColor = vec4(vCol * exp(-d * 3.0), 1.0); }';
export const SCALE = { value: 800 }; // the drawing's height in px over 2 tan(half the angle): every dot's size follows it

// sparks as short streaks of light: each knows where it is and where it was a moment ago
export function createSparks(scene, count = 900) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  const A = { from: [3], speed: [3], colour: [3], life: [4] }, at = {}; for (const [k, [z]] of Object.entries(A)) { at[k] = new THREE.InstancedBufferAttribute(new Float32Array(count * z), z); g.setAttribute(`a_${k}`, at[k]); } // life: born, how long, width, how much it falls
  g.instanceCount = 0; const uT = { value: 0 };
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: `uniform float uT; attribute vec3 a_from, a_speed, a_colour; attribute vec4 a_life; varying vec3 vCol; varying float vX;
      vec3 at(float a) { a = max(a, 0.0); vec3 p = a_from + a_speed * (1.0 - exp(-a * 1.6)) / 1.6; p.y -= a_life.w * a * a; if (a_life.w > 0.0 && p.y < 0.05) p.y = 0.05 + abs(sin(a * 9.0)) * 0.25 * exp(-a); return p; }
      void main() { float a = uT - a_life.x, u = a / a_life.y; vX = position.x; vCol = a_colour * step(0.0, a) * step(u, 1.0) * (1.0 - u * u);
        vec4 p = viewMatrix * vec4(at(a), 1.0), q = viewMatrix * vec4(at(a - 0.035), 1.0); vec2 d = p.xy - q.xy; float l = length(d); d = l > 1e-4 ? d / l : vec2(0.0, 1.0);
        vec4 v = mix(q, p, position.y); v.xy += vec2(-d.y, d.x) * position.x * max(a_life.z, -v.z * 0.0011) + d * (position.y - 0.5) * a_life.z * 2.0; gl_Position = u < 0.0 || u > 1.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * v; }`,
    // max: a thin streak's edge can lie a little outside -1 to 1, and must not take light away
    fragmentShader: 'varying vec3 vCol; varying float vX; void main() { gl_FragColor = vec4(vCol * max(0.0, 1.0 - vX * vX), 1.0); }' }));
  m.frustumCulled = false; scene.add(m); let used = 0, rnd = seeded(11);
  return {
    mesh: m, clear() { used = 0; rnd = seeded(11); /* the same sparks each time */ g.instanceCount = 0; }, show(t) { uT.value = t; },
    burst({ t, p, n: many = 60, speed = 14, up = 0, life = 0.9, colour = [9, 4.2, 1.2], size = 0.035, fall = 9, toward = null, spread = 0 }) {
      for (let i = 0; i < many && used < count; i++, used++) {
        const a = rnd() * Math.PI * 2, u = rnd() * 2 - 1, s = Math.sqrt(1 - u * u), v = speed * (0.25 + rnd() * 0.75), w = [Math.cos(a) * s * v, u * v + up, Math.sin(a) * s * v]; if (toward) for (let k = 0; k < 3; k++) w[k] = w[k] * 0.45 + toward[k] * v;
        at.from.set(p.map((x) => x + (rnd() - 0.5) * spread), used * 3); at.speed.set(w, used * 3); at.colour.set(colour.map((c) => c * (0.5 + rnd() * 0.7)), used * 3); at.life.set([t + rnd() * 0.05, life * (0.35 + rnd() * 0.65), size * (0.6 + rnd() * 0.8), fall], used * 4);
      }
      g.instanceCount = used; for (const b of Object.values(at)) b.needsUpdate = true;
    },
  };
}

export function createFlashes(scene, count = 12) {
  const geo = new THREE.PlaneGeometry(2, 2), all = Array.from({ length: count }, () => {
    const uCol = { value: new THREE.Vector3() }, uHard = { value: 0 }, uFire = { value: 0 }, m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: { uCol, uHard, uFire }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform vec3 uCol; uniform float uHard, uFire; varying vec2 vUv; ${FBM} void main() { float d = length(vUv); if (uFire > 0.0) { vec2 w = vUv / max(d, 0.001); float f = fbm(vec3(w * 2.2, d * 2.4 - uFire * 1.6 + uFire * 7.0)), g = fbm(vec3(vUv * 5.0, uFire * 2.0)), edge = 0.35 + 0.6 * f, k = smoothstep(edge, edge - 0.3, d) * smoothstep(0.2, 0.75, g + 0.25 - d * 0.2); gl_FragColor = vec4(mix(uCol * vec3(1.0, 0.45, 0.2), uCol * vec3(1.5, 1.4, 1.2), smoothstep(0.45, 0.8, g) * (1.0 - d)) * k, 1.0); return; } float g = exp(-d * d * 5.0) * (1.0 - smoothstep(0.75, 1.0, d)); gl_FragColor = vec4(uCol * mix(g, g + 6.0 * exp(-d * d * 90.0), uHard), 1.0); }` })); m.frustumCulled = false; m.visible = false; m.uCol = uCol; m.uHard = uHard; m.uFire = uFire; scene.add(m); return m; });
  return { all, show(list, cam) { all.forEach((m, i) => { const f = list[i]; m.visible = !!f && f.k > 0.001; if (!m.visible) return; m.position.set(...f.p); m.quaternion.copy(cam.quaternion); m.scale.setScalar(f.size); m.uCol.value.set(...f.colour).multiplyScalar(f.k); m.uHard.value = f.hard ?? 0; m.uFire.value = f.fire ?? 0; }); } };
}

// dust or stars: dots at given places
export function dots(places, colours, sizes, { least = 1.2, own = '' } = {}) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(places, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(colours, 3)); g.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { uScale: SCALE, uT: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fragmentShader: DOT,
    vertexShader: `uniform float uScale, uT; attribute vec3 aCol; attribute float aSize; varying vec3 vCol; void main() { vec3 p = position; vCol = aCol; ${own} vec4 v = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * v; float s = aSize * uScale / -v.z; vCol *= min(1.0, s * s / ${(least * least).toFixed(2)}); gl_PointSize = max(${least.toFixed(2)}, s); }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.time = m.uniforms.uT; return o;
}

export function bake(three, w, h, body, type = THREE.HalfFloatType) {
  const target = new THREE.WebGLRenderTarget(w, h, { type, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, wrapS: THREE.RepeatWrapping });
  const B = { texture: target.texture, again() {
    const m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `varying vec2 vUv; ${FBM}\n${body}\nvoid main() { float a = (vUv.x - 0.5) * 6.2831853, b = (vUv.y - 0.5) * 3.1415927; gl_FragColor = paint(vec3(cos(b) * sin(a), sin(b), cos(b) * cos(a))); }` });
    const s = new THREE.Scene(), q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); const was = three.getRenderTarget(); three.setRenderTarget(target); three.render(s, new THREE.Camera()); three.setRenderTarget(was); q.geometry.dispose(); m.dispose();
  } };
  B.again(); return B;
}
