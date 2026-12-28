// mock-up: room names as light. kind a: holo sign over the room, b: written in the deck round the room, c: only a sign of dots, the name for the lit one
import * as THREE from 'three';
import { ROOMS } from './rooms.js';
const F = { A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000', G: '01110 10001 10000 10111 10001 10001 01110', H: '10001 10001 10001 11111 10001 10001 10001', I: '111 010 010 010 010 010 111', M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 11001 10101 10011 10001 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110', R: '11110 10001 10001 11110 10100 10010 10001', S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', V: '10001 10001 10001 10001 10001 01010 00100', Y: '10001 10001 01010 00100 00100 00100 00100', ' ': '00 00 00 00 00 00 00' };
export function dotsOf(text) { const p = []; let x = 0; for (const ch of text.toUpperCase()) { const rows = F[ch].split(' '); rows.forEach((r, j) => [...r].forEach((b, i) => { if (b === '1') p.push([x + i, 6 - j]); })); x += rows[0].length + 1; } const w = x - 2; return { p: p.map(([a, b]) => [a - w / 2, b]), w }; }
const mat = (px, size, depth = false) => new THREE.ShaderMaterial({ uniforms: { uS: { value: size }, uPx: px, uT: { value: 0 } }, vertexShader: `attribute vec4 aCol; uniform float uS, uPx, uT; varying vec3 c; void main(){ vec4 m = modelViewMatrix * vec4(position,1.); gl_Position = projectionMatrix*m; gl_PointSize = max(uS*uPx/-m.z, 1.5); c = aCol.rgb*(0.92+0.08*sin(uT*3.+position.y*4.+aCol.a*6.)); }`, fragmentShader: 'varying vec3 c; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=dot(q,q); if(d>1.) discard; gl_FragColor=vec4(c*(1.-d*d*.7),1.); }', transparent: true, depthWrite: false, depthTest: depth, blending: THREE.AdditiveBlending });
const cloud = (list, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((q) => q.slice(0, 3)), 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(list.flatMap(([, , , k, c]) => [c.r * k, c.g * k, c.b * k, Math.random()]), 4)); const o = new THREE.Points(g, m); o.renderOrder = 20; o.frustumCulled = false; return o; };
const TAU = Math.PI * 2;
const SHAPES = { // dots about 0,0, radius 1
  bridge: (add) => { for (let k = 0; k < 4; k++) for (let i = 2; i < 13; i++) { const t = i / 12, a = k * TAU / 4 + t * 2.6; add(Math.cos(a) * t, Math.sin(a) * t); } add(0, 0); },
  hangar: (add) => { for (let j = 0; j < 9; j++) for (let i = -4; i <= 4; i++) { const y = 1 - j / 4, x = i / 4; if (Math.abs(x) <= (1 - y) / 2 && !(y < -0.35 && Math.abs(x) < (-0.35 - y) * 0.9)) add(x, y); } },
  refinery: (add) => { for (let k = 0; k < 30; k++) { const a = k / 30 * TAU, r = 0.62; let x = Math.cos(a) * r, y = Math.sin(a) * r - 0.3; if (y > 0) { x *= 1 - y / 0.5; y *= 3.6; } add(x, y); } add(0, -0.3); add(-0.2, -0.45); add(0.2, -0.45); add(0, -0.62); },
  engine: (add) => { for (let q = 0; q < 3; q++) for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, x = Math.cos(a), y = Math.sin(a) * 0.36, r = q * TAU / 6; add(x * Math.cos(r) - y * Math.sin(r), x * Math.sin(r) + y * Math.cos(r)); } add(0, 0); },
  observ: (add) => { for (let k = 0; k < 40; k++) { const a = k / 40 * TAU, r = 0.36 / Math.max(0.36, Math.abs(Math.cos(a) * Math.sin(a)) ** 0.5 * 1.1 + 0.36 * 0.6); add(Math.cos(a) * r * 0.98, Math.sin(a) * r * 0.98); } add(0, 0); },
};
export function createSigns({ scene, kind, lit = null }) {
  const px = { value: 700 }, all = [], ink = new THREE.Color('#eaf4ff'), group = new THREE.Group(); scene.add(group);
  for (const [id, R] of Object.entries(ROOMS)) {
    const T = dotsOf(R.title), col = new THREE.Color(R.paint.light), white = col.clone().lerp(ink, 0.55), g = new THREE.Group(); g.userData = { R };
    if (kind === 'a') {
      const s = 0.2, w = T.w * s / 2 + 0.9, list = T.p.map(([x, y]) => [x * s, y * s, 0, 0.95, white]);
      const top = 6 * s + 0.75, low = -0.7; // the pane: a faint field of dots, brighter towards its foot, corners of light
      for (let x = -w; x <= w + 0.01; x += 0.2) { list.push([x, low, 0, 0.55, col]); }
      for (const q of [-1, 1]) for (let k = 0; k < 4; k++) { list.push([q * (w - k * 0.2), top, 0, 0.6, col], [q * w, top - k * 0.2, 0, 0.6, col]); }
      g.add(cloud(list, mat(px, 0.21)));
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(2 * w, top - low), new THREE.ShaderMaterial({ uniforms: { c: { value: col } }, vertexShader: 'varying vec2 u; void main(){u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform vec3 c; varying vec2 u; void main(){ float k=0.015+0.09*pow(1.-u.y,2.5); gl_FragColor=vec4(c*k,0.3);}', transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor })); pane.position.y = (top + low) / 2; pane.renderOrder = 19; g.add(pane);
      const beam = []; for (let k = 0; k < 14; k++) beam.push([0, low - 0.25 - k * 0.2, 0, 0.5 * (1 - k / 14), col]); g.add(cloud(beam, mat(px, 0.16)));
    } else if (kind === 'b') {
      const s = 0.225, r = R.reach * (R.line.length < 20 ? 1.1 : 1) + 0.55, list = []; for (const [x, y] of T.p) { const rr = r + (6 - y) * s, a = x * s / (r + 3 * s); list.push([Math.sin(a) * rr, 0.06, Math.cos(a) * rr, 0.9, white]); }
      const half = T.w * s / 2 / (r + 3 * s) + 0.09; for (const q of [-1, 1]) for (let k = 0; k < 16; k++) { const a = q * (half + k * 0.035); list.push([Math.sin(a) * (r + 3 * s), 0.06, Math.cos(a) * (r + 3 * s), 0.8 * (1 - k / 16), col]); }
      g.add(cloud(list, mat(px, 0.25)));
    } else {
      const s = 1.35, list = []; SHAPES[id]((x, y) => list.push([x * s, y * s, 0, 0.95, white])); for (let k = 0; k < 44; k++) { const a = k / 44 * TAU; list.push([Math.cos(a) * 2.05, Math.sin(a) * 2.05, 0, 0.4, col]); }
      if (lit === id) { const q = 0.2; for (const [x, y] of T.p) list.push([x * q, y * q + 2.6, 0, 0.95, white]); }
      g.add(cloud(list, mat(px, 0.24))); const beam = []; for (let k = 0; k < 10; k++) beam.push([0, -2.3 - k * 0.2, 0, 0.5 * (1 - k / 10), col]); g.add(cloud(beam, mat(px, 0.16)));
    }
    group.add(g); all.push(g);
  }
  const e = new THREE.Euler(0, 0, 0, 'YXZ'), way = new THREE.Vector3();
  return { group, update(cam, t, size) { px.value = size; way.setFromMatrixColumn(cam.matrixWorld, 2); const yaw = Math.atan2(way.x, way.z), pitch = Math.asin(way.y);
    for (const g of all) { const R = g.userData.R; if (kind === 'b') { g.position.set(R.x, 0, R.z); g.rotation.set(0, yaw, 0); } else { g.position.set(R.x, R.high + (kind === 'a' ? 2.8 : 4.4), R.z); g.position.x -= Math.sin(yaw) * (kind === 'a' ? 3 : 1.5); g.position.z -= Math.cos(yaw) * (kind === 'a' ? 3 : 1.5); e.set(-pitch * 0.8, yaw, 0); g.rotation.copy(e); } g.children.forEach((o) => o.material.uniforms.uT && (o.material.uniforms.uT.value = t)); } } };
}
