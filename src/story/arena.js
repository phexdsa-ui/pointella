// Where a staged fight happens (games/fight.html): a ground of dots that ripples when a blow lands,
// sparks at the blow, dust when a body falls, soft shadows, a camera shake. All of it follows from the
// time alone, so a frame can be drawn again.
//   createArena(scene)  .burst(event) (fight.js: { t, kind, p, power }), .update(t, [[x, hip height, z], ...]) (z: 0 when left out),
//                       .shake(t) -> [x, y], .scale(px) (the lens, for the dots' size), .reset(t), .live (sparks alight)
import * as THREE from 'three';

const MAX = 6, EACH = 90; // bursts at once, sparks in each
const COLOUR = { hit: [1, 0.78, 0.35], block: [0.35, 0.8, 1], land: [0.55, 0.62, 0.8] };
const SPARK = 0.7, DUST = 1.2; // seconds they last

const dots = (vertex, uniforms = {}) => new THREE.ShaderMaterial({
  uniforms: { uScale: { value: 800 }, uT: { value: 0 }, ...uniforms }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: `uniform float uScale, uT; varying vec3 vCol; ${vertex}`,
  fragmentShader: `varying vec3 vCol; void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float d = dot(q, q); if (d > 1.0) discard; vec3 c = vCol * exp(-d * 2.5); gl_FragColor = vec4(c, clamp(max(c.r, max(c.g, c.b)), 0.0, 1.0)); }`,
});

export function createArena(scene) {
  // the ground: dots every 0.8, fading out, rings running out from the last blows
  const pts = []; for (let x = -34; x <= 34; x += 0.8) for (let z = -16; z <= 12; z += 0.8) pts.push(x, 0, z);
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const waves = Array.from({ length: MAX }, () => new THREE.Vector4(0, 0, -99, 0)); // x, z, when, power
  const gm = dots(`uniform vec4 uW[${MAX}]; void main() { vec3 p = position; float g = 0.0;
      for (int i = 0; i < ${MAX}; i++) { float a = uT - uW[i].z; if (a > 0.0 && a < 1.6) { float d = distance(p.xz, uW[i].xy), r = a * 11.0; g += uW[i].w * exp(-pow((d - r) * 0.9, 2.0)) * (1.0 - a / 1.6); } }
      p.y += g * 0.35; vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv;
      float f = exp(-pow(length(p.xz * vec2(1.0, 1.5)) / 19.0, 2.0)); vCol = vec3(0.27, 0.56, 1.0) * f * (0.9 + g * 1.6);
      gl_PointSize = max(1.0, (0.17 + g * 0.12) * uScale / -mv.z); }`, { uW: { value: waves } });
  const ground = new THREE.Points(gg, gm); ground.frustumCulled = false; ground.renderOrder = -1; scene.add(ground);

  // the sparks: each burst its own stretch of dots
  const n = MAX * EACH, from = new Float32Array(n * 3), vel = new Float32Array(n * 3), col = new Float32Array(n * 3), born = new Float32Array(n).fill(-99), life = new Float32Array(n).fill(1);
  const sg = new THREE.BufferGeometry();
  for (const [k, a, s] of [['position', from, 3], ['aVel', vel, 3], ['aCol', col, 3], ['aBorn', born, 1], ['aLife', life, 1]]) sg.setAttribute(k, new THREE.BufferAttribute(a, s).setUsage(THREE.DynamicDrawUsage));
  const sm = dots(`attribute vec3 aVel, aCol; attribute float aBorn, aLife; void main() { float a = uT - aBorn, u = a / aLife; vec3 p = position + aVel * (1.0 - exp(-a * 4.0)) / 4.0 * 3.0; p.y = max(0.05, p.y - 5.0 * a * a * step(aLife, 0.9));
      vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; float on = step(0.0, a) * step(u, 1.0); vCol = aCol * on * (1.0 - u) * (1.0 - u) * 1.6; gl_PointSize = on * max(1.5, (0.3 - 0.14 * u) * uScale / -mv.z); }`);
  const sparks = new THREE.Points(sg, sm); sparks.frustumCulled = false; scene.add(sparks);

  // a soft shadow under each of the two
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), r = x.createRadialGradient(32, 32, 2, 32, 32, 32); r.addColorStop(0, 'rgba(2,3,8,.9)'); r.addColorStop(1, 'rgba(2,3,8,0)'); x.fillStyle = r; x.fillRect(0, 0, 64, 64);
  const shade = new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false });
  const shadows = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), shade); m.rotation.x = -Math.PI / 2; m.position.y = 0.02; m.renderOrder = -2; scene.add(m); return m; });

  let next = 0, seed = 7, shocks = [];
  const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
  const A = {
    burst({ t, kind, p, power = 1 }) {
      const k = next++ % MAX, C = COLOUR[kind] ?? COLOUR.hit, dust = kind === 'land', count = Math.min(EACH, Math.round(EACH * (dust ? 1 : 0.4 + power * 0.35)));
      waves[k].set(p[0], p[2], t, (dust ? 1.1 : kind === 'block' ? 0.35 : 0.6) * power);
      for (let i = 0; i < EACH; i++) {
        const o = k * EACH + i, a = rnd() * Math.PI * 2, u = rnd() * 2 - 1, s = Math.sqrt(1 - u * u), v = (3 + rnd() * 9) * (0.7 + power * 0.4), w = 0.55 + rnd() * 0.45;
        from.set([p[0], p[1] + (dust ? 0.2 : 0), p[2]], o * 3);
        vel.set(dust ? [Math.cos(a) * v, rnd() * 1.6, Math.sin(a) * v] : [Math.cos(a) * s * v, u * v + 1.5, Math.sin(a) * s * v], o * 3);
        col.set(C.map((q) => (rnd() < 0.2 ? 1 : q) * w), o * 3); born[o] = i < count ? t : -99; life[o] = (dust ? DUST : SPARK) * w;
      }
      for (const g of Object.values(sg.attributes)) g.needsUpdate = true;
      shocks.push({ t, k: (kind === 'block' ? 0.4 : 1) * power }); shocks = shocks.slice(-MAX);
    },
    update(t, feet) {
      gm.uniforms.uT.value = sm.uniforms.uT.value = t;
      feet.forEach(([wx, h, wz = 0], i) => { const flat = Math.max(0, 1 - h / 4); shadows[i].position.x = wx; shadows[i].position.z = wz; shadows[i].scale.set(5 + flat * 6, 4, 1); });
    },
    shake(t) { let a = 0; for (const s of shocks) { const d = t - s.t; if (d >= 0 && d < 0.5) a += s.k * Math.exp(-d * 9) * 0.22; } return [Math.sin(t * 97) * a, Math.cos(t * 83) * a]; },
    scale(px) { gm.uniforms.uScale.value = sm.uniforms.uScale.value = px; },
    reset() { born.fill(-99); sg.attributes.aBorn.needsUpdate = true; for (const w of waves) w.z = -99; shocks = []; },
    live: (t) => { let k = 0; for (let i = 0; i < n; i++) if (t >= born[i] && t < born[i] + life[i]) k++; return k; },
  };
  return A;
}
